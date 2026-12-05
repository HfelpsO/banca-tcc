import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Checkbox } from '../components/Checkbox';
import { Input } from '../components/Input';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { TextArea } from '../components/TextArea';
import { usuarioService } from '../services/usuarioService';
import { bancaService } from '../services/bancaService';
import { professorService } from '../services/professorService';
import { avaliacaoService } from '../services/avaliacaoService';
import { tccService } from '../services/tccService';
import { calcularNotaFinal, calcularResultado } from '../models/Avaliacao';
import { agoraIso, formatarDataHora } from '../models/Formatacao';
import type { Avaliacao } from '../models/Avaliacao';
import type { Banca } from '../models/Banca';
import type { Professor } from '../models/Professor';

// RF13 e RF14 — Registrar avaliação e calcular o resultado
export const AvaliacaoBanca = () => {
  const { id } = useParams();
  const usuario = usuarioService.usuarioLogado()!;
  const [banca, setBanca] = useState<Banca>();
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [avaliacoes, setAvaliacoes] = useState<Avaliacao[]>([]);
  const [form, setForm] = useState({ nota: '', parecer: '', exigeCorrecoes: false });
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);

  const carregar = async () => {
    try {
      const b = await bancaService.buscarPorId(Number(id), '?_expand=tcc&_embed=membrosBanca');
      setBanca(b);
      setProfessores(await professorService.listar('?_expand=usuario'));
      setAvaliacoes(await avaliacaoService.listar());
    } catch {
      setErro('Erro ao carregar. Verifique se o "npm run api" está rodando.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregar();
  }, [id]);

  if (carregando) return <Spinner />;
  if (!banca) return <Alert variant="danger">{erro || 'Banca não encontrada.'}</Alert>;

  const membros = banca.membrosBanca ?? [];
  const titulares = membros.filter((m) => m.papel !== 'SUPLENTE');
  const avaliacaoDe = (membroId: number) => avaliacoes.find((a) => a.membroBancaId === membroId);
  const eu = professores.find((p) => p.usuarioId === usuario.id);
  const meuMembro = titulares.find((m) => m.professorId === eu?.id);
  const podeAvaliar = banca.status === 'CONFIRMADA' && meuMembro && !avaliacaoDe(meuMembro.id);

  const salvar = async () => {
    const nota = Number(form.nota.replace(',', '.'));
    const novosErros: Record<string, string> = {};
    if (form.nota === '' || isNaN(nota) || nota < 0 || nota > 10) novosErros.nota = 'A nota deve ser de 0 a 10.';
    if (!form.parecer.trim()) novosErros.parecer = 'Escreva o parecer.';
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0 || !meuMembro) return;

    try {
      const nova = await avaliacaoService.criar({
        membroBancaId: meuMembro.id, nota, parecer: form.parecer.trim(),
        exigeCorrecoes: form.exigeCorrecoes, registradaEm: agoraIso(),
      });

      // RF14: quando todos os titulares avaliarem, calcula a nota final e o resultado
      const daBanca = [...avaliacoes, nova].filter((a) => titulares.some((m) => m.id === a.membroBancaId));
      if (daBanca.length === titulares.length) {
        const notaFinal = calcularNotaFinal(daBanca);
        const resultado = calcularResultado(daBanca);
        await bancaService.atualizar(banca.id, { status: 'REALIZADA', notaFinal, resultado });
        await tccService.atualizar(banca.tccId, { status: resultado });
        setMensagem(`Todos avaliaram. Nota final ${notaFinal} — ${resultado}.`);
      } else {
        setMensagem('Avaliação registrada. Aguardando os outros membros.');
      }
      carregar();
    } catch {
      setErro('Erro ao salvar a avaliação.');
    }
  };

  return (
    <>
      <h2 className="mb-1">Banca: {banca.tcc?.titulo}</h2>
      <p className="mb-4">{formatarDataHora(banca.dataHoraInicio)} <Badge>{banca.status}</Badge></p>
      {mensagem && <Alert variant="success" onClose={() => setMensagem('')}>{mensagem}</Alert>}
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}
      {banca.resultado && (
        <Alert variant="info">Nota final: <strong>{banca.notaFinal}</strong> — <Badge>{banca.resultado}</Badge></Alert>
      )}
      <div className="row">
        <div className="col-lg-7">
          <Card title="Membros e notas">
            <Table
              data={membros}
              columns={[
                { titulo: 'Professor', render: (m) => professores.find((p) => p.id === m.professorId)?.usuario?.nome },
                { titulo: 'Papel', render: (m) => m.papel },
                { titulo: 'Nota', render: (m) => avaliacaoDe(m.id)?.nota ?? '-' },
                { titulo: 'Parecer', render: (m) => avaliacaoDe(m.id)?.parecer ?? '-' },
                { titulo: 'Exige correções', render: (m) => (avaliacaoDe(m.id)?.exigeCorrecoes ? 'Sim' : '-') },
              ]}
            />
          </Card>
        </div>
        {podeAvaliar && (
          <div className="col-lg-5">
            <Card title="Minha avaliação">
              <Input label="Nota (0 a 10)" name="nota" type="number" value={form.nota} error={erros.nota}
                onChange={(v) => setForm({ ...form, nota: v })} />
              <TextArea label="Parecer" name="parecer" rows={4} value={form.parecer} error={erros.parecer}
                onChange={(v) => setForm({ ...form, parecer: v })} />
              <Checkbox label="Exige correções" name="exigeCorrecoes" checked={form.exigeCorrecoes}
                onChange={(v) => setForm({ ...form, exigeCorrecoes: v })} />
              <Button onClick={salvar}>Registrar avaliação</Button>
            </Card>
          </div>
        )}
      </div>
    </>
  );
};
