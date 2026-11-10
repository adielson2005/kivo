'use client';

/**
 * Último recurso: erro no próprio layout raiz. Este arquivo substitui o documento inteiro,
 * sem os estilos globais — por isso o estilo fica aqui mesmo, simples.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="pt-BR">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', background: '#f7f4ec', color: '#1a1f2c' }}>
        <title>Algo não carregou · Painel Kivo Lab</title>
        <main style={{ maxWidth: 560, margin: '0 auto', padding: '80px 16px' }}>
          <h1 style={{ fontSize: 24, margin: '0 0 12px' }}>Algo não carregou</h1>
          <p style={{ margin: '0 0 20px', lineHeight: 1.5 }}>
            O painel teve um problema ao abrir. Tente de novo; se continuar, avise quem cuida do servidor.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              minHeight: 44,
              padding: '0 16px',
              border: 0,
              borderRadius: 12,
              background: '#0b1533',
              color: '#f7f4ec',
              fontWeight: 600,
              cursor: 'pointer',
            }}>
            Tentar de novo
          </button>
        </main>
      </body>
    </html>
  );
}
