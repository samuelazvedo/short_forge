output "api_domain_name" {
  value = aws_cloudfront_distribution.api.domain_name
}

output "admin_domain_name" {
  value = aws_cloudfront_distribution.admin.domain_name
}
