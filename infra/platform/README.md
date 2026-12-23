# infra/platform

Hosts the JH KubeAgents frontend at **https://kubeagents.jessamyh.com**. It is a static site: a private S3 bucket behind CloudFront, with DNS in Cloudflare. It costs a few cents a month when idle and stays up between cluster sessions.

The identity layer (`infra/bootstrap`) must exist first. It creates the roles that CI uses to deploy into what this layer creates.

## What it creates

All AWS resources are tagged `project = jh-kubeagents`.

| Resource | Details |
|---|---|
| S3 bucket `jh-kubeagents-frontend-<account id>` | Private. Block Public Access on. Versioning on. SSE-S3 (AES256). Object ownership `BucketOwnerEnforced`, so ACLs are disabled. A lifecycle rule expires noncurrent object versions after 30 days. |
| Bucket policy | Allows `s3:GetObject` only to CloudFront, and only for this distribution (`AWS:SourceArn`). |
| CloudFront origin access control | SigV4, always signing, for the S3 origin. |
| CloudFront distribution | Default root object `index.html`. HTTP redirects to HTTPS. Compression on. Managed `CachingOptimized` cache policy. Managed `SecurityHeadersPolicy` response headers policy. `PriceClass_All`, because the cheaper classes exclude Australia. HTTP/2 and HTTP/3, IPv6, TLS 1.2 minimum, SNI only. |
| SPA routing | 403 and 404 from the origin return `/index.html` with status 200, so React Router handles deep links. |
| ACM certificate | For `kubeagents.jessamyh.com`, in `us-east-1` (CloudFront requires it), DNS validated. |
| Cloudflare DNS records | The ACM validation CNAME, and `kubeagents` CNAME to the CloudFront domain. Both are DNS only (not proxied). |

The bucket name ends with the AWS account ID so it is globally unique. The name matches the `jh-kubeagents-frontend-*` pattern in the bootstrap deploy role.

Cloudflare DNS records carry a comment that names the project. They have no `project` tag because Cloudflare tags need a paid plan.

## Requirements

- Terraform 1.10 or newer
- AWS credentials for the account, able to create the resources above
- A Cloudflare API token and the zone ID of `jessamyh.com`
- The existing Terraform state bucket (the same one `infra/bootstrap` uses)

### Environment variables

| Variable | Value |
|---|---|
| `CLOUDFLARE_API_TOKEN` | A Cloudflare API token with **Zone > DNS > Edit** on the `jessamyh.com` zone only. Export it in your shell. Never put it in a file in this repo. |
| `AWS_PROFILE` or `AWS_ACCESS_KEY_ID` and friends | Your usual AWS credentials. |

### Files you create (git-ignored)

| File | Contents |
|---|---|
| `backend.hcl` | `bucket = "<your state bucket>"`. Template: `backend.hcl.example`. |
| `terraform.tfvars` | `cloudflare_zone_id = "<32 hex characters>"`. Template: `terraform.tfvars.example`. |

State is stored at `jh-kubeagents/platform/terraform.tfstate` with a native lock file (`use_lockfile = true`).

## Apply it

```sh
cd infra/platform

cp backend.hcl.example backend.hcl
cp terraform.tfvars.example terraform.tfvars
# Edit both files.

export CLOUDFLARE_API_TOKEN=...   # do not commit or echo this

terraform init -backend-config=backend.hcl
terraform fmt -check
terraform validate
terraform plan -out=tfplan
```

The first plan should add 13 resources. Read it, then:

```sh
terraform apply tfplan
terraform output
```

Expect the apply to take several minutes. It waits for ACM to see the validation record, then for CloudFront to deploy.

## After applying

1. Open https://kubeagents.jessamyh.com. The bucket is empty until the frontend is deployed, so CloudFront returns the error page at first.
2. Deploy the build with the `jh-kubeagents-frontend-deploy` role from CI, or by hand:

   ```sh
   cd frontend && npm run build
   aws s3 sync dist/ "s3://$(terraform -chdir=../infra/platform output -raw bucket_name)/" --delete
   aws cloudfront create-invalidation \
     --distribution-id "$(terraform -chdir=../infra/platform output -raw distribution_id)" \
     --paths "/*"
   ```

## Outputs

| Output | Use |
|---|---|
| `bucket_name` | Target of the deploy sync |
| `distribution_id` | Target of the cache invalidation |
| `cloudfront_domain` | What the CNAME points to |
| `site_url` | The public URL |

## Notes

- **Old versions are kept for 30 days.** Versioning is on, and a `--delete` sync leaves the replaced files as noncurrent versions. The lifecycle rule `expire-noncurrent-versions` removes them after 30 days, so a bad deploy can be rolled back by restoring a version within that window. Current versions are never expired.
- **Destroying.** `terraform destroy` fails while the bucket holds objects or versions. Empty it first, including versions and delete markers. The distribution takes several minutes to delete.
- **Cloudflare proxying is off on purpose.** CloudFront must see the request directly, and proxying through Cloudflare would put two CDNs in front of the site.
