export function generateStaticParams() {
  return [{ id: '1' }];
}

export default async function LeadEditPage({
  params,
}: {
  params: { id: string };
}) {
  const { id } = params;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold">Editar Lead #{id}</h1>
      <p className="text-muted-foreground mt-2">
        Formulário de edição do lead.
      </p>
      <a
        href={`/leads/${id}`}
        className="px-4 py-2 rounded bg-muted text-muted-foreground text-sm hover:bg-accent"
      >
        Voltar para visualização
      </a>
      <a
        href="/leads"
        className="mt-4 inline-block px-4 py-2 rounded bg-[#2563EB] text-white hover:bg-[#2563EB]"
      >
        Voltar para os leads
      </a>
    </div>
  );
}
