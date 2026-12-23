variable "aws_region" {
  description = "Region for the S3 bucket and the AWS provider."
  type        = string
  default     = "ap-southeast-2"
}

variable "project" {
  description = "Value of the project tag applied to every taggable resource."
  type        = string
  default     = "jh-kubeagents"
}

variable "site_domain" {
  description = "Public host name of the frontend."
  type        = string
  default     = "kubeagents.jessamyh.com"
}

variable "cloudflare_zone_id" {
  description = "ID of the Cloudflare zone that contains site_domain. Set it in terraform.tfvars (not committed)."
  type        = string

  validation {
    condition     = can(regex("^[0-9a-f]{32}$", var.cloudflare_zone_id))
    error_message = "A Cloudflare zone ID is 32 lower-case hex characters."
  }
}

variable "bucket_name_prefix" {
  description = "Prefix of the frontend bucket name. Must match the frontend bucket pattern in infra/bootstrap (jh-kubeagents-frontend-*)."
  type        = string
  default     = "jh-kubeagents-frontend-"

  validation {
    condition     = startswith(var.bucket_name_prefix, "jh-kubeagents-frontend-")
    error_message = "The bucket name must start with jh-kubeagents-frontend- so the bootstrap deploy role can write to it."
  }
}
