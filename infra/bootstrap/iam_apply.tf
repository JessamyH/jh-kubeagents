locals {
  bootstrap_role_arns = [
    for name in values(local.role_names) : "arn:aws:iam::${local.account_id}:role/${name}"
  ]
}

# Write access for `terraform apply` of infra/platform: an S3 bucket for the
# frontend, a CloudFront distribution, an ACM certificate, and the IAM roles and
# policies that belong to those. Reads come from the shared read document.
data "aws_iam_policy_document" "apply" {
  source_policy_documents = [data.aws_iam_policy_document.read_resources.json]

  # --- S3: bucket management only. No object access. ---
  statement {
    sid    = "S3ManageBuckets"
    effect = "Allow"
    actions = [
      "s3:CreateBucket",
      "s3:DeleteBucket",
      "s3:DeleteBucketPolicy",
      "s3:PutBucket*",
      "s3:Put*Configuration",
    ]
    resources = ["arn:aws:s3:::${var.resource_name_pattern}"]
  }

  # --- CloudFront: distributions, origin access control, policies, functions. ---
  # CloudFront ARNs hold generated IDs, so they cannot be matched by name.
  statement {
    sid    = "CloudFrontManage"
    effect = "Allow"
    actions = [
      "cloudfront:CreateDistribution*",
      "cloudfront:UpdateDistribution*",
      "cloudfront:DeleteDistribution",
      "cloudfront:CreateOriginAccessControl",
      "cloudfront:UpdateOriginAccessControl",
      "cloudfront:DeleteOriginAccessControl",
      "cloudfront:CreateCachePolicy",
      "cloudfront:UpdateCachePolicy",
      "cloudfront:DeleteCachePolicy",
      "cloudfront:CreateResponseHeadersPolicy",
      "cloudfront:UpdateResponseHeadersPolicy",
      "cloudfront:DeleteResponseHeadersPolicy",
      "cloudfront:CreateFunction",
      "cloudfront:UpdateFunction",
      "cloudfront:PublishFunction",
      "cloudfront:DeleteFunction",
      "cloudfront:TagResource",
      "cloudfront:UntagResource",
    ]
    resources = ["*"]
  }

  # --- ACM: the certificate for CloudFront, in us-east-1 only. ---
  statement {
    sid    = "AcmManageCertificates"
    effect = "Allow"
    actions = [
      "acm:DeleteCertificate",
      "acm:AddTagsToCertificate",
      "acm:RemoveTagsFromCertificate",
    ]
    resources = ["arn:aws:acm:${local.acm_region}:${local.account_id}:certificate/*"]
  }

  statement {
    sid       = "AcmRequestCertificate"
    effect    = "Allow"
    actions   = ["acm:RequestCertificate"]
    resources = ["*"]
    condition {
      test     = "StringEquals"
      variable = "aws:RequestedRegion"
      values   = [local.acm_region]
    }
  }

  # --- IAM: only roles and policies named jh-kubeagents-*. ---
  statement {
    sid    = "IamManageOwnRoles"
    effect = "Allow"
    actions = [
      "iam:CreateRole",
      "iam:DeleteRole",
      "iam:UpdateRole",
      "iam:UpdateAssumeRolePolicy",
      "iam:TagRole",
      "iam:UntagRole",
      "iam:PutRolePolicy",
      "iam:DeleteRolePolicy",
    ]
    resources = ["arn:aws:iam::${local.account_id}:role/${var.resource_name_pattern}"]
  }

  # Attaching is limited to customer policies from this project, so the role
  # cannot attach AWS-managed policies such as AdministratorAccess.
  statement {
    sid       = "IamAttachOwnPolicies"
    effect    = "Allow"
    actions   = ["iam:AttachRolePolicy", "iam:DetachRolePolicy"]
    resources = ["arn:aws:iam::${local.account_id}:role/${var.resource_name_pattern}"]
    condition {
      test     = "ArnLike"
      variable = "iam:PolicyARN"
      values   = ["arn:aws:iam::${local.account_id}:policy/${var.resource_name_pattern}"]
    }
  }

  statement {
    sid    = "IamManageOwnPolicies"
    effect = "Allow"
    actions = [
      "iam:CreatePolicy",
      "iam:DeletePolicy",
      "iam:CreatePolicyVersion",
      "iam:DeletePolicyVersion",
      "iam:TagPolicy",
      "iam:UntagPolicy",
    ]
    resources = ["arn:aws:iam::${local.account_id}:policy/${var.resource_name_pattern}"]
  }

  # --- State: read and write for infra/platform only. Not bootstrap. ---
  statement {
    sid       = "StateBucketList"
    effect    = "Allow"
    actions   = ["s3:ListBucket"]
    resources = [local.state_bucket_arn]
  }

  statement {
    sid       = "StatePlatformReadWrite"
    effect    = "Allow"
    actions   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]
    resources = ["${local.state_bucket_arn}/${var.state_key_prefix}/platform/*"]
  }

  # The pattern jh-kubeagents-* also matches the three roles in this layer.
  # Deny changes to them, so a compromised apply run cannot widen its own
  # access or the access of the other two roles.
  statement {
    sid    = "DenyChangesToBootstrapRoles"
    effect = "Deny"
    actions = [
      "iam:DeleteRole",
      "iam:UpdateRole",
      "iam:UpdateAssumeRolePolicy",
      "iam:TagRole",
      "iam:UntagRole",
      "iam:PutRolePolicy",
      "iam:DeleteRolePolicy",
      "iam:AttachRolePolicy",
      "iam:DetachRolePolicy",
      "iam:PutRolePermissionsBoundary",
      "iam:DeleteRolePermissionsBoundary",
    ]
    resources = local.bootstrap_role_arns
  }
}

resource "aws_iam_role" "apply" {
  name               = local.role_names.apply
  description        = "Terraform apply for infra/platform from the main branch of ${var.github_repository}."
  assume_role_policy = data.aws_iam_policy_document.trust["apply"].json
}

resource "aws_iam_role_policy" "apply" {
  name   = "apply-platform"
  role   = aws_iam_role.apply.id
  policy = data.aws_iam_policy_document.apply.json
}
