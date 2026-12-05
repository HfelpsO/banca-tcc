import { useEffect, useState } from 'react';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { Select } from '../components/Select';
import { Spinner } from '../components/Spinner';
import { usuarioService } from '../services/usuarioService';
import { tccService } from '../services/tccService';
import { arquivoService } from '../services/arquivoService';
import { professorService } from '../services/professorService';
import { salaService } from '../services/salaService';
import { bancaService } from '../services/bancaService';
import { membroBancaService } from '../services/membroBancaService';
import { buscarConflitoDeSala } from '../models/Banca';
import { agoraIso } from '../models/Formatacao';
import type { ArquivoTcc } from '../models/ArquivoTcc';
import type { ModalidadeBanca } from '../models/Banca';
import type { PapelMembro } from '../models/MembroBanca';
import type { Professor } from '../models/Professor';
import type { Sala } from '../models/Sala';
import type { Tcc } from '../models/Tcc';

const MODALIDADES = ['PRESENCIAL', 'REMOTA', 'HIBRIDA'].map((m) => ({ value: m, label: m }));
const VAZIO = {
  avaliador1: '', avaliador2: '', suplente: '', dataHora: '', duracao: '60',
  modalidade: 'PRESENCIAL' as ModalidadeBanca, salaId: '', link: '',
};

// RF10 e RF11 — Solicitar banca
export const SolicitarBanca = () => {
  const usuario = usuarioService.usuarioLogado()!;
  const [tcc, setTcc] = useState<Tcc>();
  const [pdfAprovado, setPdfAprovado] = useState<ArquivoTcc>();
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [salas, setSalas] = useState<Sala[]>([]);
  const [form, setForm] = useState(VAZIO);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);

  const carregar = async () => {
    try {
      const dados = await tccService.buscarDoUsuario(usuario.id);
      setTcc(dados.tcc);
      if (dados.tcc) {
        const aprovados = await arquivoService.listar(
          `?tccId=${dados.tcc.id}&tipo=PRE_BANCA&status=APROVADO_ORIENTADOR&_sort=versao&_order=desc`,
        );
        setPdfAprovado(aprovados[0]);
      }
      setProfessores(await professorService.listar('?_expand=usuario'));
      setSalas(await salaService.listar());
    } catch {
      setErro('Erro ao carregar. Verifique se o "npm run api" está rodando.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregar();
  }, []);

  if (carregando) return <Spinner />;
  if (!tcc) return <Alert variant="warning">Cadastre seu TCC em "Meu TCC" antes de solicitar a banca.</Alert>;
  if (mensagem) return <Alert variant="success">{mensagem}</Alert>;

  // RF10: só pode solicitar com o TCC APTO_BANCA
  if (tcc.status !== 'APTO_BANCA' || !pdfAprovado) {
    return (
      <Alert variant="warning">
        A banca só pode ser solicitada quando o orientador aprovar o PDF de pré-banca (TCC em APTO_BANCA).
        Status atual: <Badge>{tcc.status}</Badge>
      </Alert>
    );
  }

  const precisaSala = form.modalidade !== 'REMOTA';
  const precisaLink = form.modalidade !== 'PRESENCIAL';

  const solicitar = async () => {
    const novosErros: Record<string, string> = {};
    if (!form.avaliador1) novosErros.avaliador1 = 'Escolha o avaliador.';
    if (!form.avaliador2) novosErros.avaliador2 = 'Escolha o avaliador.';
    else if (form.avaliador2 === form.avaliador1) novosErros.avaliador2 = 'Os avaliadores devem ser diferentes.';
    if (form.suplente && [form.avaliador1, form.avaliador2].includes(form.suplente)) {
      novosErros.suplente = 'O suplente não pode ser um dos avaliadores.';
    }
    if (!form.dataHora) novosErros.dataHora = 'Informe a data e a hora.';
    if (precisaSala && !form.salaId) novosErros.salaId = 'Escolha a sala.';
    if (precisaLink && !form.link.trim()) novosErros.link = 'Informe o link da reunião.';
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    const dataHoraInicio = form.dataHora + ':00';
    const duracaoMinutos = Number(form.duracao);
    try {
      // RF11: não deixa marcar duas bancas na mesma sala no mesmo horário
      if (precisaSala && buscarConflitoDeSala(await bancaService.listar(), Number(form.salaId), dataHoraInicio, duracaoMinutos)) {
        setErros({ salaId: 'Já existe uma banca nessa sala nesse horário.' });
        return;
      }

      const banca = await bancaService.criar({
        tccId: tcc.id,
        salaId: precisaSala ? Number(form.salaId) : null,
        arquivoAvaliadoId: pdfAprovado.id,
        dataHoraInicio,
        duracaoMinutos,
        modalidade: form.modalidade,
        linkRemoto: precisaLink ? form.link.trim() : '',
        status: 'SOLICITADA',
        criadoEm: agoraIso(),
      });

      // presidente = orientador; os convites já ficam aceitos para simplificar
      const membros: [number, PapelMembro][] = [
        [tcc.orientadorId, 'PRESIDENTE'],
        [Number(form.avaliador1), 'AVALIADOR'],
        [Number(form.avaliador2), 'AVALIADOR'],
      ];
      if (form.suplente) membros.push([Number(form.suplente), 'SUPLENTE']);
      for (const [professorId, papel] of membros) {
        await membroBancaService.criar({
          bancaId: banca.id, professorId, papel, statusConvite: 'ACEITO', respondidoEm: agoraIso(),
        });
      }

      await tccService.atualizar(tcc.id, { status: 'AGENDADO' });
      setMensagem('Banca solicitada! Agora o coordenador precisa confirmar.');
    } catch {
      setErro('Erro ao solicitar a banca.');
    }
  };

  // o orientador já é o presidente, então não aparece na lista
  const opcoesProfessores = professores
    .filter((p) => p.id !== tcc.orientadorId)
    .map((p) => ({ value: String(p.id), label: p.usuario?.nome ?? '' }));
  const orientador = professores.find((p) => p.id === tcc.orientadorId);

  return (
    <>
      <h2 className="mb-4">Solicitar banca</h2>
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}
      <div className="row">
        <div className="col-lg-6">
          <Card title="Membros">
            <p>Presidente (orientador): <strong>{orientador?.usuario?.nome}</strong></p>
            <Select label="Avaliador 1" name="avaliador1" value={form.avaliador1} options={opcoesProfessores}
              placeholder="Selecione..." error={erros.avaliador1} onChange={(v) => setForm({ ...form, avaliador1: v })} />
            <Select label="Avaliador 2" name="avaliador2" value={form.avaliador2} options={opcoesProfessores}
              placeholder="Selecione..." error={erros.avaliador2} onChange={(v) => setForm({ ...form, avaliador2: v })} />
            <Select label="Suplente (opcional)" name="suplente" value={form.suplente} options={opcoesProfessores}
              placeholder="Nenhum" error={erros.suplente} onChange={(v) => setForm({ ...form, suplente: v })} />
          </Card>
        </div>
        <div className="col-lg-6">
          <Card title="Data e local">
            <Input label="Data e hora" name="dataHora" type="datetime-local" value={form.dataHora} error={erros.dataHora}
              onChange={(v) => setForm({ ...form, dataHora: v })} />
            <Input label="Duração (minutos)" name="duracao" type="number" value={form.duracao}
              onChange={(v) => setForm({ ...form, duracao: v })} />
            <Select label="Modalidade" name="modalidade" value={form.modalidade} options={MODALIDADES}
              onChange={(v) => setForm({ ...form, modalidade: v as ModalidadeBanca })} />
            {precisaSala && (
              <Select label="Sala" name="salaId" value={form.salaId} placeholder="Selecione..." error={erros.salaId}
                options={salas.map((s) => ({ value: String(s.id), label: `${s.nome} – ${s.bloco}` }))}
                onChange={(v) => setForm({ ...form, salaId: v })} />
            )}
            {precisaLink && (
              <Input label="Link da reunião" name="link" type="url" value={form.link} error={erros.link}
                onChange={(v) => setForm({ ...form, link: v })} />
            )}
            <Button onClick={solicitar}>Solicitar banca</Button>
          </Card>
        </div>
      </div>
    </>
  );
};
