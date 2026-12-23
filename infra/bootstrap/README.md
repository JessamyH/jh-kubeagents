# infra/bootstrap

The permanent identity layer for JH KubeAgents. It creates the three IAM roles that GitHub Actions uses to reach AWS, and nothing else. It holds no application resources, so it is never destroyed with the runtime stack.

## What it creates

All resources are tagged `project = jh-kubeagents`.

| Role | Assumed from | Allowed |
|---|---|---|
| `jh-kubeagents-tf-plan` | pull requests in `JessamyH/jh-kubeagents` | Read-only refresh of S3, CloudFront, ACM and IAM resources named `jh-kubeagents-*`. Read access to this project's state. Writes only `*.tflock` lock files. |
| `jh-kubeagents-tf-apply` | the `main` branch only | Everything `infra/platform` needs: manage `jh-kubeagents-*` S3 buckets (bucket settings, no objects), CloudFront distributions and related policies, ACM certificates in us-east-1, `jh-kubeagents-*` IAM roles and policies. Read and write on `jh-kubeagents/platform/*` in the state bucket. |
| `jh-kubeagents-frontend-deploy` | the `main` branch only | `s3:PutObject` and `s3:DeleteObject` on `jh-kubeagents-frontend-*` buckets, `s3:ListBucket` on those buckets, and `cloudfront:CreateInvalidation`. |

Trust is set by the OIDC `sub` claim, which must match exactly:

- plan: `repo:<owner>@<owner id>/<repo>@<repo id>:pull_request`
- apply and frontend-deploy: `repo:<owner>@<owner id>/<repo>@<repo id>:ref:refs/heads/main`

GitHub puts the numeric owner ID and repository ID into the `sub` claim, so the trust policies match them too. The IDs are the variables `github_owner_id` and `github_repository_id`. Get them with `curl -s https://api.github.com/repos/JessamyH/jh-kubeagents` (`id` and `owner.id`). A deleted and re-created repository gets a new ID and cannot reuse this trust.

The `aud` claim must be `sts.amazonaws.com`. No other repository, branch or tag can assume these roles. If a workflow uses a GitHub `environment:`, the `sub` claim changes and these trust policies must be updated to match.

### Reused, not created

- The GitHub OIDC provider `token.actions.githubusercontent.com` already exists in the account. It is read with a data source and never changed.
- The Terraform state bucket already exists. It is used for state and referenced in IAM policies, not created.

### Limits to know about

- The apply role can create IAM roles and policies named `jh-kubeagents-*`, so it can in principle grant itself more access through a new role. It is limited to attaching `jh-kubeagents-*` customer policies, and an explicit deny stops it from changing the three roles in this layer. Treat a merge to `main` as the approval step.
- CloudFront resource ARNs contain generated IDs, so CloudFront write actions apply to all distributions in the account.
- With `use_lockfile`, `terraform plan` writes a `<key>.tflock` object. The plan role may write only objects that end in `.tflock`. Running PR plans with `-lock=false` also works, and then that permission is unused.
- The state bucket's `s3:ListBucket` is not restricted by prefix. Terraform needs it to tell a missing state file from a denied one.

## Files

| File | Purpose |
|---|---|
| `versions.tf` | Terraform and provider versions, S3 backend with `use_lockfile = true` |
| `providers.tf` | AWS provider with the `project` default tag |
| `variables.tf` | Inputs. `state_bucket_name`, `github_owner_id` and `github_repository_id` have no default. |
| `main.tf` | Account lookup, OIDC provider lookup, trust policies |
| `iam_plan.tf`, `iam_apply.tf`, `iam_frontend_deploy.tf` | One role and policy each |
| `outputs.tf` | Role ARNs for the GitHub Actions workflows |
| `backend.hcl.example` | Template for the untracked `backend.hcl` |
| `terraform.tfvars.example` | Template for the untracked `terraform.tfvars` |

Account IDs, e-mail addresses and the state bucket name are not committed. They come from `backend.hcl` and `terraform.tfvars`, which are git-ignored. Account IDs are read at plan time from your credentials.

## Apply it

This layer is applied by hand from your machine, because the roles it creates are what CI uses. CI cannot create its own access.

Requirements: Terraform 1.10 or newer, and AWS credentials for the account with permission to create IAM roles.

```sh
cd infra/bootstrap

cp backend.hcl.example backend.hcl
cp terraform.tfvars.example terraform.tfvars
# Edit both: set the name of your existing state bucket, and the GitHub owner and repository IDs.

terraform init -backend-config=backend.hcl
terraform fmt -check
terraform validate
terraform plan -out=tfplan
```

Read the plan. It should add 6 resources: three roles and three inline policies. Then:

```sh
terraform apply tfplan
terraform output
```

State is stored at `jh-kubeagents/bootstrap/terraform.tfstate` in the state bucket, with a native lock file next to it.

## Using the roles in GitHub Actions

Give the workflow `permissions: id-token: write` and use `aws-actions/configure-aws-credentials` with the role ARN from `terraform output`. Store the ARNs as repository variables, not in the repo.

## Change or remove

Edit the `.tf` files and run plan and apply as above. To remove the layer, run `terraform destroy` here. Do this only after `infra/platform` and the workflows that use these roles are gone.
