terraform {
  required_version = ">= 1.6"

  required_providers {
    oci = {
      source  = "oracle/oci"
      version = "~> 7.0"
    }
  }
}

# Credenciais pelo arquivo ~/.oci/config (perfil DEFAULT) ou pelas variáveis
# TF_VAR_* / OCI_*; nada de chave no repositório.
provider "oci" {
  region = var.region
}
