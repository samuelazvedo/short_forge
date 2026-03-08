data "aws_route53_zone" "selected" {
  name         = var.zone_name
  private_zone = false
}

resource "aws_route53_record" "api" {
  zone_id = data.aws_route53_zone.selected.zone_id
  name    = "go.${var.zone_name}"
  type    = "A"

  alias {
    name                   = var.api_cf_domain
    zone_id                = "Z2FDTNDATAQYW2"
    evaluate_target_health = false
  }
}

resource "aws_route53_record" "admin" {
  zone_id = data.aws_route53_zone.selected.zone_id
  name    = "admin.${var.zone_name}"
  type    = "A"

  alias {
    name                   = var.admin_cf_domain
    zone_id                = "Z2FDTNDATAQYW2"
    evaluate_target_health = false
  }
}
