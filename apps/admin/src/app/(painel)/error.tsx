'use client';

import { ErrorNotice, type ErrorProps } from '@/components/ErrorNotice';

/** Erro ao montar uma página do painel: o menu continua, e dá para tentar de novo. */
export default function PanelError(props: ErrorProps) {
  return <ErrorNotice {...props} />;
}
