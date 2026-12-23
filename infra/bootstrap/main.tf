data "aws_caller_identity" "current" {}

# The GitHub OIDC provider already exists in this account (created for another
# project). Look it up. This layer never creates or changes it.
data "aws_iam_openid_connect_provider" "github" {
  url = "https://token.actions.githubusercontent.com"
}

locals {
  account_id = data.aws_caller_identity.current.account_id
  oidc_arn   = data.aws_iam_openid_connect_provider.github.arn

  role_names = {
    plan            = "jh-kubeagents-tf-plan"
    apply           = "jh-kubeagents-tf-apply"
    frontend_deploy = "jh-kubeagents-frontend-deploy"
  }

  github_owner = split("/", var.github_repository)[0]
  github_name  = split("/", var.github_repository)[1]

  # GitHub puts the owner ID and repository ID into the OIDC `sub` claim:
  #   repo:<owner>@<owner id>/<repo>@<repo id>:<context>
  # Matching the IDs as well as the names means a deleted and re-created
  # repository, or a transferred one, cannot reuse the trust.
  sub_repo = "repo:${local.github_owner}@${var.github_owner_id}/${local.github_name}@${var.github_repository_id}"

  # Subject claims GitHub puts in the OIDC token. Anything else is refused.
  sub_pull_request = "${local.sub_repo}:pull_request"
  sub_main_branch  = "${local.sub_repo}:ref:refs/heads/main"

  state_bucket_arn = "arn:aws:s3:::${var.state_bucket_name}"

  # CloudFront certificates must live in us-east-1.
  acm_region = "us-east-1"
}

# Trust policy: only GitHub's OIDC provider, only for sts.amazonaws.com,
# only for the exact subject(s) given.
data "aws_iam_policy_document" "trust" {
  for_each = {
    plan            = local.sub_pull_request
    apply           = local.sub_main_branch
    frontend_deploy = local.sub_main_branch
  }

  statement {
    sid     = "GitHubOidc"
    effect  = "Allow"
    actions = ["sts:AssumeRoleWithWebIdentity"]

    principals {
      type        = "Federated"
      identifiers = [local.oidc_arn]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:sub"
      values   = [each.value]
    }
  }
}
