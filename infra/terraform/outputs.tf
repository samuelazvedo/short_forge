output "cloudfront_api_domain" {
  value = module.cloudfront.api_domain_name
}

output "cloudfront_admin_domain" {
  value = module.cloudfront.admin_domain_name
}

output "alb_dns" {
  value = module.alb.dns_name
}
