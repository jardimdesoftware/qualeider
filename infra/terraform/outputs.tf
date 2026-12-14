output "public_ip" {
  description = "IP público reservado: é o registro A de alexandrejota.me e o secret OCI_HOST."
  value       = oci_core_public_ip.qualact.ip_address
}

output "instance_ocid" {
  description = "OCID da VM."
  value       = oci_core_instance.qualact.id
}

output "ssh" {
  description = "Comando para entrar na VM."
  value       = "ssh ubuntu@${oci_core_public_ip.qualact.ip_address}"
}
