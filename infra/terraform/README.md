# Infraestrutura como código — VM de produção (OCI)

Este módulo descreve, em Terraform, a infraestrutura onde o QuaLact roda em
produção (https://alexandrejota.me). É a versão declarativa da seção
"Preparação da VM" de [`docs/operations/PRODUCTION.md`](../../docs/operations/PRODUCTION.md).

| Arquivo | O que define |
|---|---|
| `network.tf` | VCN, sub-rede pública, internet gateway, rotas e a security list (22 só do IP administrativo, 80 e 443) |
| `compute.tf` | VM `VM.Standard.A1.Flex` (aarch64, 1 OCPU, 6 GB, disco de 50 GB), Ubuntu LTS, IP público **reservado** |
| `cloud-init.yaml` | Docker Engine + Compose, nginx, certbot, firewall local e `/opt/qualeider/app` |
| `variables.tf` / `terraform.tfvars.example` | Região, compartimento, imagem, chave SSH e IP administrativo |
| `outputs.tf` | IP público (registro A do domínio e secret `OCI_HOST`) |

Nenhuma credencial fica no repositório. O provider lê `~/.oci/config`, e o
`terraform.tfvars` está no `.gitignore`.

## Criar do zero

```bash
cd infra/terraform
cp terraform.tfvars.example terraform.tfvars   # preencher
terraform init
terraform plan
terraform apply
```

Depois do `apply`:

1. aponte o registro A de `alexandrejota.me`, `www` e `qualact` para o output
   `public_ip`;
2. atualize os secrets `OCI_HOST` e `OCI_SSH_KNOWN_HOSTS` do environment
   `production`;
3. rode **Configure QuaLact host routing** (nginx do host + certificado),
   **Deploy latest images to OCI** com `all`, e, se quiser observabilidade,
   **Observabilidade e Portainer em produção**.

## Adotar a VM que já existe

A VM de produção atual foi criada pelo console da OCI antes deste módulo. Para
o Terraform passar a gerenciá-la sem recriar nada, importe os recursos com os
OCIDs do console:

```bash
terraform import oci_core_vcn.qualact                 <ocid da VCN>
terraform import oci_core_internet_gateway.qualact    <ocid do internet gateway>
terraform import oci_core_route_table.public          <ocid da route table>
terraform import oci_core_security_list.public        <ocid da security list>
terraform import oci_core_subnet.public               <ocid da sub-rede>
terraform import oci_core_instance.qualact            <ocid da instância>
terraform import oci_core_public_ip.qualact           <ocid do IP reservado>
terraform plan   # deve mostrar só ajustes de nome/descrição, nunca "replace"
```

Se o `plan` mostrar `replace` na instância, **não aplique**: ajuste as
variáveis (shape, imagem, AD) até o plano ficar sem substituição.

## Proteções

- `admin_cidr` não aceita `0.0.0.0/0`, então o SSH nunca fica aberto para a
  Internet.
- O IP reservado tem `prevent_destroy`: recriar a VM não muda o DNS.
- Imagem e cloud-init são ignorados depois da criação. Mudanças na VM vão
  pelos workflows de deploy, não recriando a instância.
- Grafana, Prometheus e Portainer não têm regra de entrada: escutam em
  `127.0.0.1` e são acessados por túnel SSH.

## Validação

O workflow **Terraform** (`.github/workflows/terraform.yml`) roda
`terraform fmt -check` e `terraform validate` em todo PR que muda
`infra/terraform`.
