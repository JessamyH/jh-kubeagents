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

variable "github_owner_id" {
  description = "Numeric GitHub ID of the repository owner. Part of the OIDC sub claim. Find it with: curl -s https://api.github.com/repos/OWNER/REPO (owner.id)."
  type        = string

  validation {
    condition     = can(regex("^[0-9]+$", var.github_owner_id))
    error_message = "The owner ID is a number, for example 173381663."
  }
}

variable "github_repository_id" {
  description = "Numeric GitHub ID of the repository. Part of the OIDC sub claim. Find it with: curl -s https://api.github.com/repos/OWNER/REPO (id)."
  type        = string

  validation {
    condition     = can(regex("^[0-9]+$", var.github_repository_id))
    error_message = "The repository ID is a number, for example 1480032335."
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
