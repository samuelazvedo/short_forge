variable "aws_region" {
  type        = string
  description = "AWS region to deploy resources."
}

variable "vpc_cidr" {
  type        = string
  description = "VPC CIDR block."
  default     = "10.0.0.0/16"
}

variable "app_image" {
  type        = string
  description = "Docker image for the API service."
}

variable "dynamodb_table_name" {
  type        = string
  description = "DynamoDB table name for short links."
  default     = "ShortLinks"
}

variable "admin_bucket_name" {
  type        = string
  description = "S3 bucket name for admin frontend."
}

variable "zone_name" {
  type        = string
  description = "Route53 hosted zone name (e.g. seudominio.com)."
}
