import { useEffect, useState } from 'react';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { FileInput } from '../components/FileInput';
import { Select } from '../components/Select';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { TextArea } from '../components/TextArea';
import { usuarioService } from '../services/usuarioService';
import { tccService } from '../services/tccService';
import { arquivoService, calcularHashSha256 } from '../services/arquivoService';
import { formatarTamanho, validarArquivoPdf } from '../models/ArquivoTcc';
import { agoraIso, formatarDataHora } from '../models/Formatacao';
import type { ArquivoTcc, TipoArquivo } from '../models/ArquivoTcc';
import type { Tcc } from '../models/Tcc';

const TIPOS = ['PRE_BANCA', 'VERSAO_CORRIGIDA', 'VERSAO_FINAL'].map((t) => ({ value: t, label: t }));

// RF06, RF07 e RF08 — Envio do PDF e histórico de versões
export const EnvioPdf = () => {
  const usuario = usuarioService.usuarioLogado()!;
  const [tcc, setTcc] = useState<Tcc>();
  const [arquivos, setArquivos] = useState<ArquivoTcc[]>([]);
  const [tipo, setTipo] = useState<TipoArquivo>('PRE_BANCA');
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [observacao, setObservacao] = useState('');
  const [erroArquivo, setErroArquivo] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);

  const carregar = async () => {
    try {
      const dados = await tccService.buscarDoUsuario(usuario.id);
      setTcc(dados.tcc);
      if (dados.tcc) setArquivos(await arquivoService.listar(`?tccId=${dados.tcc.id}&_sort=versao&_order=desc`));
    } catch {
      setErro('Erro ao carregar. Verifique se o "npm run api" está rodando.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregar();
  }, []);

  // RF07: valida assim que o arquivo é escolhido
  const selecionar = (novo: File | null) => {
    setArquivo(novo);
    setErroArquivo(novo ? validarArquivoPdf(novo) : '');
  };

  const enviar = async () => {
    const mensagemErro = validarArquivoPdf(arquivo);
    setErroArquivo(mensagemErro);
    if (mensagemErro || !arquivo || !tcc) return;

    setEnviando(true);
    try {
      const versao = arquivos.length > 0 ? arquivos[0].versao + 1 : 1; // a lista vem da maior versão para a menor
      await arquivoService.criar({
        tccId: tcc.id,
        enviadoPor: usuario.id,
        tipo,
        versao,
        nomeOriginal: arquivo.name,
        caminhoStorage: `uploads/tcc-${tcc.id}/v${versao}-${arquivo.name}`,
        mimeType: arquivo.type,
        tamanhoBytes: arquivo.size,
        hashSha256: await calcularHashSha256(arquivo),
        enviadoEm: agoraIso(),
        status: 'PENDENTE',
        observacao: observacao.trim(),
      });
      setMensagem(`PDF enviado como versão v${versao}. Aguarde a avaliação do orientador.`);
      setArquivo(null);
      setObservacao('');
      carregar();
    } catch {
      setErro('Erro ao enviar o arquivo.');
    } finally {
      setEnviando(false);
    }
  };

  if (carregando) return <Spinner />;
  if (!tcc) return <Alert variant="warning">Cadastre seu TCC em "Meu TCC" antes de enviar o PDF.</Alert>;

  return (
    <>
      <h2 className="mb-4">Enviar PDF</h2>
      {mensagem && <Alert variant="success" onClose={() => setMensagem('')}>{mensagem}</Alert>}
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}
      <div className="row">
        <div className="col-lg-4">
          <Card title="Nova versão">
            <Select label="Tipo" name="tipo" value={tipo} options={TIPOS} onChange={(v) => setTipo(v as TipoArquivo)} />
            {/* a key muda depois do envio para limpar o campo */}
            <FileInput key={arquivos.length} label="Arquivo PDF (máx. 20 MB)" accept="application/pdf"
              onChange={selecionar} error={erroArquivo} />
            <TextArea label="Observação para o orientador" name="observacao" rows={2}
              value={observacao} onChange={setObservacao} />
            <Button onClick={enviar} disabled={enviando}>{enviando ? 'Enviando...' : 'Enviar'}</Button>
          </Card>
        </div>
        <div className="col-lg-8">
          <Card title="Histórico de versões">
            <Table
              data={arquivos}
              columns={[
                { titulo: 'Versão', render: (a) => `v${a.versao}` },
                { titulo: 'Tipo', render: (a) => a.tipo },
                { titulo: 'Arquivo', render: (a) => a.nomeOriginal },
                { titulo: 'Tamanho', render: (a) => formatarTamanho(a.tamanhoBytes) },
                { titulo: 'Enviado em', render: (a) => formatarDataHora(a.enviadoEm) },
                { titulo: 'Status', render: (a) => <Badge>{a.status}</Badge> },
                { titulo: 'Observação', render: (a) => a.observacao },
              ]}
            />
          </Card>
        </div>
      </div>
    </>
  );
};
