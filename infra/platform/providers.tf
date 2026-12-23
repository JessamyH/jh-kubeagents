provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      project = var.project
    }
  }
}

# CloudFront only accepts certificates from us-east-1.
provider "aws" {
  alias  = "us_east_1"
  region = "us-east-1"

  default_tags {
    tags = {
      project = var.project
    }
  }
}

# The API token is read from the CLOUDFLARE_API_TOKEN environment variable.
# It is never set in code or in a variable file.
provider "cloudflare" {}
