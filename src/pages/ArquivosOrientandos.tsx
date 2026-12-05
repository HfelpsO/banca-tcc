import { useEffect, useState } from 'react';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Modal } from '../components/Modal';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { TextArea } from '../components/TextArea';
import { usuarioService } from '../services/usuarioService';
import { professorService } from '../services/professorService';
import { tccService } from '../services/tccService';
import { arquivoService } from '../services/arquivoService';
import { formatarTamanho } from '../models/ArquivoTcc';
import { formatarDataHora } from '../models/Formatacao';
import type { ArquivoTcc } from '../models/ArquivoTcc';
import type { Tcc } from '../models/Tcc';

// RF08 e RF09 — O orientador vê as versões dos orientandos e aprova ou rejeita
export const ArquivosOrientandos = () => {
  const usuario = usuarioService.usuarioLogado()!;
  const [tccs, setTccs] = useState<Tcc[]>([]);
  const [arquivos, setArquivos] = useState<ArquivoTcc[]>([]);
  const [rejeitando, setRejeitando] = useState<ArquivoTcc | null>(null);
  const [motivo, setMotivo] = useState('');
  const [erroMotivo, setErroMotivo] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);

  const carregar = async () => {
    try {
      const [professor] = await professorService.listar(`?usuarioId=${usuario.id}`);
      if (!professor) return;
      setTccs(await tccService.listar(`?orientadorId=${professor.id}`));
      setArquivos(await arquivoService.listar('?_sort=versao&_order=desc'));
    } catch {
      setErro('Erro ao carregar. Verifique se o "npm run api" está rodando.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregar();
  }, []);

  const aprovar = async (arquivo: ArquivoTcc, tcc: Tcc) => {
    await arquivoService.atualizar(arquivo.id, { status: 'APROVADO_ORIENTADOR' });
    // RF09: aprovar uma versão PRE_BANCA deixa o TCC apto para a banca
    if (arquivo.tipo === 'PRE_BANCA' && tcc.status === 'EM_ANDAMENTO') {
      await tccService.atualizar(tcc.id, { status: 'APTO_BANCA' });
    }
    setMensagem(`Versão v${arquivo.versao} aprovada.`);
    carregar();
  };

  const rejeitar = async () => {
    if (!rejeitando) return;
    if (!motivo.trim()) {
      setErroMotivo('Informe o motivo.');
      return;
    }
    // o motivo fica na observação, e o aluno vê no histórico
    await arquivoService.atualizar(rejeitando.id, { status: 'REJEITADO', observacao: motivo.trim() });
    setMensagem(`Versão v${rejeitando.versao} rejeitada.`);
    setRejeitando(null);
    carregar();
  };

  if (carregando) return <Spinner />;

  return (
    <>
      <h2 className="mb-4">PDFs dos orientandos</h2>
      {mensagem && <Alert variant="success" onClose={() => setMensagem('')}>{mensagem}</Alert>}
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}
      {tccs.length === 0 && <Alert variant="info">Você ainda não orienta nenhum TCC.</Alert>}

      {tccs.map((tcc) => (
        <Card key={tcc.id} title={tcc.titulo}>
          <p>Status do TCC: <Badge>{tcc.status}</Badge></p>
          <Table
            data={arquivos.filter((a) => a.tccId === tcc.id)}
            columns={[
              { titulo: 'Versão', render: (a) => `v${a.versao}` },
              { titulo: 'Tipo', render: (a) => a.tipo },
              { titulo: 'Arquivo', render: (a) => a.nomeOriginal },
              { titulo: 'Tamanho', render: (a) => formatarTamanho(a.tamanhoBytes) },
              { titulo: 'Enviado em', render: (a) => formatarDataHora(a.enviadoEm) },
              { titulo: 'Observação', render: (a) => a.observacao },
              { titulo: 'Status', render: (a) => <Badge>{a.status}</Badge> },
            ]}
            renderActions={(a) => a.status === 'PENDENTE' && (
              <>
                <Button size="sm" variant="success" onClick={() => aprovar(a, tcc)}>Aprovar</Button>{' '}
                <Button size="sm" variant="outline-danger"
                  onClick={() => { setRejeitando(a); setMotivo(''); setErroMotivo(''); }}>Rejeitar</Button>
              </>
            )}
          />
        </Card>
      ))}

      <Modal show={rejeitando !== null} title={`Rejeitar versão v${rejeitando?.versao}`} onClose={() => setRejeitando(null)}>
        <TextArea label="Motivo da rejeição" name="motivo" value={motivo} onChange={setMotivo} error={erroMotivo} />
        <Button variant="danger" onClick={rejeitar}>Rejeitar</Button>
      </Modal>
    </>
  );
};
