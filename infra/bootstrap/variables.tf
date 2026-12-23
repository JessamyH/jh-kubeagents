variable "aws_region" {
  description = "Region for the AWS provider."
  type        = string
  default     = "ap-southeast-2"
}

variable "project" {
  description = "Value of the project tag applied to every resource."
  type        = string
  default     = "jh-kubeagents"
}

variable "github_repository" {
  description = "GitHub repository (owner/name) that the roles trust. No other repository can assume them."
  type        = string
  default     = "JessamyH/jh-kubeagents"

  validation {
    condition     = can(regex("^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$", var.github_repository))
    error_message = "Use the form owner/name, for example JessamyH/jh-kubeagents."
  }
}

variable "state_bucket_name" {
  description = "Name of the existing S3 bucket that holds Terraform state. Set it in terraform.tfvars (not committed)."
  type        = string
}

variable "state_key_prefix" {
  description = "Key prefix in the state bucket that belongs to this project."
  type        = string
  default     = "jh-kubeagents"
}

variable "frontend_bucket_pattern" {
  description = "Name pattern of the frontend buckets that the deploy role may write to."
  type        = string
  default     = "jh-kubeagents-frontend-*"
}

variable "resource_name_pattern" {
  description = "Name pattern for the S3 buckets, IAM roles and IAM policies that infra/platform may manage."
  type        = string
  default     = "jh-kubeagents-*"
}
