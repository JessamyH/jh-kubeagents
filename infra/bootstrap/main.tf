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

  # Subject claims GitHub puts in the OIDC token. Anything else is refused.
  sub_pull_request = "repo:${var.github_repository}:pull_request"
  sub_main_branch  = "repo:${var.github_repository}:ref:refs/heads/main"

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
