output "plan_role_arn" {
  description = "Role for terraform plan on pull requests."
  value       = aws_iam_role.plan.arn
}

output "apply_role_arn" {
  description = "Role for terraform apply on main."
  value       = aws_iam_role.apply.arn
}

output "frontend_deploy_role_arn" {
  description = "Role for the frontend upload and CloudFront invalidation on main."
  value       = aws_iam_role.frontend_deploy.arn
}

output "github_oidc_provider_arn" {
  description = "The existing GitHub OIDC provider these roles trust."
  value       = local.oidc_arn
}
