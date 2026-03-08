resource "aws_dynamodb_table" "short_links" {
  name         = var.table_name
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "Code"

  attribute {
    name = "Code"
    type = "S"
  }

  ttl {
    attribute_name = "Ttl"
    enabled        = true
  }

  tags = {
    Name = "shortforge-shortlinks"
  }
}
