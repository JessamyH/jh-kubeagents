output "bucket_name" {
  description = "Frontend bucket. The deploy workflow syncs the build here."
  value       = aws_s3_bucket.frontend.bucket
}

output "distribution_id" {
  description = "CloudFront distribution ID, used for cache invalidation."
  value       = aws_cloudfront_distribution.frontend.id
}

output "cloudfront_domain" {
  description = "CloudFront domain name that the CNAME points to."
  value       = aws_cloudfront_distribution.frontend.domain_name
}

output "site_url" {
  description = "Public URL of the frontend."
  value       = "https://${var.site_domain}"
}
