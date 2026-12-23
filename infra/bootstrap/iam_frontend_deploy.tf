data "aws_iam_policy_document" "frontend_deploy" {
  statement {
    sid       = "ListFrontendBucket"
    effect    = "Allow"
    actions   = ["s3:ListBucket"]
    resources = ["arn:aws:s3:::${var.frontend_bucket_pattern}"]
  }

  statement {
    sid       = "WriteFrontendObjects"
    effect    = "Allow"
    actions   = ["s3:PutObject", "s3:DeleteObject"]
    resources = ["arn:aws:s3:::${var.frontend_bucket_pattern}/*"]
  }

  statement {
    sid       = "InvalidateCloudFront"
    effect    = "Allow"
    actions   = ["cloudfront:CreateInvalidation"]
    resources = ["arn:aws:cloudfront::${local.account_id}:distribution/*"]
  }
}

resource "aws_iam_role" "frontend_deploy" {
  name               = local.role_names.frontend_deploy
  description        = "Uploads the frontend build and invalidates CloudFront, from the main branch of ${var.github_repository}."
  assume_role_policy = data.aws_iam_policy_document.trust["frontend_deploy"].json
}

resource "aws_iam_role_policy" "frontend_deploy" {
  name   = "frontend-deploy"
  role   = aws_iam_role.frontend_deploy.id
  policy = data.aws_iam_policy_document.frontend_deploy.json
}
