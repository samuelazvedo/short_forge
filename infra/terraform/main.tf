terraform {
  required_version = ">= 1.5.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

module "network" {
  source   = "./modules/network"
  vpc_cidr = var.vpc_cidr
}

module "dynamodb" {
  source     = "./modules/dynamodb"
  table_name = var.dynamodb_table_name
}

module "alb" {
  source         = "./modules/alb"
  vpc_id         = module.network.vpc_id
  public_subnets = module.network.public_subnets
}

module "ecs" {
  source           = "./modules/ecs"
  vpc_id           = module.network.vpc_id
  public_subnets   = module.network.public_subnets
  app_image        = var.app_image
  target_group_arn = module.alb.target_group_arn
}

module "s3" {
  source      = "./modules/s3"
  bucket_name = var.admin_bucket_name
}

module "cloudfront" {
  source          = "./modules/cloudfront"
  alb_dns         = module.alb.dns_name
  admin_s3_bucket = module.s3.bucket_domain
}

module "route53" {
  source            = "./modules/route53"
  zone_name         = var.zone_name
  api_cf_domain     = module.cloudfront.api_domain_name
  admin_cf_domain   = module.cloudfront.admin_domain_name
}
