# Read access that `terraform plan` needs to refresh infra/platform and this
# layer. Shared by the plan role and (merged in) the apply role. No write actions.
data "aws_iam_policy_document" "read_resources" {
  statement {
    sid    = "S3ReadBucketConfig"
    effect = "Allow"
    actions = [
      "s3:ListBucket",
      "s3:ListBucketVersions",
      "s3:GetBucket*",
      "s3:Get*Configuration",
    ]
    resources = ["arn:aws:s3:::${var.resource_name_pattern}"]
  }

  statement {
    sid       = "CloudFrontRead"
    effect    = "Allow"
    actions   = ["cloudfront:Get*", "cloudfront:List*", "cloudfront:Describe*"]
    resources = ["*"]
  }

  statement {
    sid    = "AcmReadCertificates"
    effect = "Allow"
    actions = [
      "acm:DescribeCertificate",
      "acm:GetCertificate",
      "acm:ListTagsForCertificate",
    ]
    resources = ["arn:aws:acm:${local.acm_region}:${local.account_id}:certificate/*"]
  }

  statement {
    sid       = "AcmList"
    effect    = "Allow"
    actions   = ["acm:ListCertificates"]
    resources = ["*"]
    condition {
      test     = "StringEquals"
      variable = "aws:RequestedRegion"
      values   = [local.acm_region]
    }
  }

  statement {
    sid    = "IamReadOwnResources"
    effect = "Allow"
    actions = [
      "iam:GetRole",
      "iam:GetRolePolicy",
      "iam:ListRolePolicies",
      "iam:ListAttachedRolePolicies",
      "iam:ListInstanceProfilesForRole",
      "iam:ListRoleTags",
      "iam:GetPolicy",
      "iam:GetPolicyVersion",
      "iam:ListPolicyVersions",
      "iam:ListPolicyTags",
    ]
    resources = [
      "arn:aws:iam::${local.account_id}:role/${var.resource_name_pattern}",
      "arn:aws:iam::${local.account_id}:policy/${var.resource_name_pattern}",
    ]
  }

  statement {
    sid       = "IamReadOidcProvider"
    effect    = "Allow"
    actions   = ["iam:GetOpenIDConnectProvider"]
    resources = [local.oidc_arn]
  }

  statement {
    sid       = "IamListOidcProviders"
    effect    = "Allow"
    actions   = ["iam:ListOpenIDConnectProviders"]
    resources = ["*"]
  }
}

data "aws_iam_policy_document" "plan" {
  source_policy_documents = [data.aws_iam_policy_document.read_resources.json]

  statement {
    sid       = "StateBucketList"
    effect    = "Allow"
    actions   = ["s3:ListBucket"]
    resources = [local.state_bucket_arn]
  }

  statement {
    sid       = "StateRead"
    effect    = "Allow"
    actions   = ["s3:GetObject"]
    resources = ["${local.state_bucket_arn}/${var.state_key_prefix}/*"]
  }

  # With use_lockfile, even a plan writes and removes a small `<key>.tflock`
  # object. Allowed for lock files only; state files stay read-only.
  statement {
    sid       = "StateLockFiles"
    effect    = "Allow"
    actions   = ["s3:PutObject", "s3:DeleteObject"]
    resources = ["${local.state_bucket_arn}/${var.state_key_prefix}/*.tflock"]
  }
}

resource "aws_iam_role" "plan" {
  name               = local.role_names.plan
  description        = "Terraform plan from pull requests in ${var.github_repository}. Read-only."
  assume_role_policy = data.aws_iam_policy_document.trust["plan"].json
}

resource "aws_iam_role_policy" "plan" {
  name   = "plan-read-only"
  role   = aws_iam_role.plan.id
  policy = data.aws_iam_policy_document.plan.json
}
