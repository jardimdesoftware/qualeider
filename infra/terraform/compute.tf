resource "oci_core_instance" "qualact" {
  compartment_id      = var.compartment_ocid
  availability_domain = var.availability_domain
  display_name        = var.instance_name
  shape               = "VM.Standard.A1.Flex"

  shape_config {
    ocpus         = var.ocpus
    memory_in_gbs = var.memory_in_gbs
  }

  source_details {
    source_type             = "image"
    source_id               = var.image_ocid
    boot_volume_size_in_gbs = var.boot_volume_size_in_gbs
  }

  create_vnic_details {
    subnet_id        = oci_core_subnet.public.id
    assign_public_ip = false # o IP público reservado é ligado abaixo
    hostname_label   = "qualact"
  }

  metadata = {
    ssh_authorized_keys = var.ssh_public_key
    user_data           = base64encode(file("${path.module}/cloud-init.yaml"))
  }

  # A imagem e o cloud-init só valem na criação; mudanças posteriores na VM são
  # feitas pelos workflows de deploy, não recriando a instância.
  lifecycle {
    ignore_changes = [source_details[0].source_id, metadata["user_data"]]
  }
}

data "oci_core_vnic_attachments" "qualact" {
  compartment_id = var.compartment_ocid
  instance_id    = oci_core_instance.qualact.id
}

data "oci_core_private_ips" "qualact" {
  vnic_id = data.oci_core_vnic_attachments.qualact.vnic_attachments[0].vnic_id
}

# IP reservado: sobrevive à recriação da VM, então o DNS de alexandrejota.me
# não precisa mudar.
resource "oci_core_public_ip" "qualact" {
  compartment_id = var.compartment_ocid
  lifetime       = "RESERVED"
  display_name   = "qualact-ip"
  private_ip_id  = data.oci_core_private_ips.qualact.private_ips[0].id

  lifecycle {
    prevent_destroy = true
  }
}
