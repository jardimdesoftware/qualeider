variable "region" {
  description = "Região da OCI onde a VM roda."
  type        = string
  default     = "us-ashburn-1"
}

variable "compartment_ocid" {
  description = "OCID do compartimento onde os recursos ficam."
  type        = string
}

variable "availability_domain" {
  description = "Nome do availability domain (ex.: \"Uocm:US-ASHBURN-AD-1\")."
  type        = string
}

variable "image_ocid" {
  description = "OCID da imagem Ubuntu LTS para aarch64 (Canonical-Ubuntu-24.04-aarch64)."
  type        = string
}

variable "ssh_public_key" {
  description = "Chave pública SSH do usuário ubuntu (a mesma do secret OCI_SSH_PRIVATE_KEY do deploy)."
  type        = string
}

variable "admin_cidr" {
  description = "Faixa liberada para SSH (22/tcp). Use o IP administrativo, nunca 0.0.0.0/0."
  type        = string

  validation {
    condition     = can(cidrhost(var.admin_cidr, 0)) && var.admin_cidr != "0.0.0.0/0"
    error_message = "admin_cidr precisa ser um CIDR válido e diferente de 0.0.0.0/0."
  }
}

variable "instance_name" {
  description = "Nome de exibição da VM."
  type        = string
  default     = "qualact-producao"
}

variable "ocpus" {
  description = "OCPUs da shape VM.Standard.A1.Flex."
  type        = number
  default     = 1
}

variable "memory_in_gbs" {
  description = "Memória em GB da shape VM.Standard.A1.Flex."
  type        = number
  default     = 6
}

variable "boot_volume_size_in_gbs" {
  description = "Tamanho do disco de boot em GB."
  type        = number
  default     = 50
}

variable "vcn_cidr" {
  description = "Faixa da VCN."
  type        = string
  default     = "10.0.0.0/16"
}

variable "subnet_cidr" {
  description = "Faixa da sub-rede pública."
  type        = string
  default     = "10.0.0.0/24"
}
