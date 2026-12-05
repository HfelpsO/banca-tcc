import { useEffect, useState } from 'react';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { Select } from '../components/Select';
import { Spinner } from '../components/Spinner';
import { TextArea } from '../components/TextArea';
import { usuarioService } from '../services/usuarioService';
import { periodoService } from '../services/periodoService';
import { professorService } from '../services/professorService';
import { tccService } from '../services/tccService';
import { agoraIso } from '../models/Formatacao';
import type { Aluno } from '../models/Aluno';
import type { Professor } from '../models/Professor';
import type { Tcc } from '../models/Tcc';

// RF05 — Cadastrar TCC (se já existir, edita)
export const CadastroTcc = () => {
  const usuario = usuarioService.usuarioLogado()!;
  const [aluno, setAluno] = useState<Aluno>();
  const [tcc, setTcc] = useState<Tcc>();
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [form, setForm] = useState({ titulo: '', resumo: '', palavrasChave: '', orientadorId: '', coorientadorId: '' });
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);

  const carregar = async () => {
    try {
      setProfessores(await professorService.listar('?_expand=usuario'));
      const dados = await tccService.buscarDoUsuario(usuario.id);
      setAluno(dados.aluno);
      setTcc(dados.tcc);
      if (dados.tcc) {
        const t = dados.tcc;
        setForm({
          titulo: t.titulo, resumo: t.resumo, palavrasChave: t.palavrasChave,
          orientadorId: String(t.orientadorId), coorientadorId: t.coorientadorId ? String(t.coorientadorId) : '',
        });
      }
    } catch {
      setErro('Erro ao carregar. Verifique se o "npm run api" está rodando.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregar();
  }, []);

  const salvar = async () => {
    const novosErros: Record<string, string> = {};
    if (!form.titulo.trim()) novosErros.titulo = 'Informe o título.';
    if (!form.resumo.trim()) novosErros.resumo = 'Informe o resumo.';
    if (!form.palavrasChave.trim()) novosErros.palavrasChave = 'Informe as palavras-chave.';
    if (!form.orientadorId) novosErros.orientadorId = 'Selecione o orientador.';
    if (form.coorientadorId && form.coorientadorId === form.orientadorId) {
      novosErros.coorientadorId = 'O coorientador deve ser diferente do orientador.';
    }
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0 || !aluno) return;

    const dados = {
      titulo: form.titulo.trim(),
      resumo: form.resumo.trim(),
      palavrasChave: form.palavrasChave.trim(),
      orientadorId: Number(form.orientadorId),
      coorientadorId: form.coorientadorId ? Number(form.coorientadorId) : null,
    };
    try {
      if (tcc) {
        setTcc(await tccService.atualizar(tcc.id, dados));
      } else {
        // o TCC entra no período letivo mais recente
        const periodos = await periodoService.listar('?_sort=id&_order=desc');
        if (periodos.length === 0) {
          setErro('Nenhum período letivo cadastrado. Peça ao coordenador para cadastrar um.');
          return;
        }
        setTcc(await tccService.criar({
          ...dados, alunoId: aluno.id, periodoId: periodos[0].id, status: 'EM_ANDAMENTO', criadoEm: agoraIso(),
        }));
      }
      setMensagem('TCC salvo.');
    } catch {
      setErro('Erro ao salvar o TCC.');
    }
  };

  if (carregando) return <Spinner />;

  const opcoesProfessores = professores.map((p) => ({ value: String(p.id), label: p.usuario?.nome ?? '' }));

  return (
    <>
      <h2 className="mb-4">Meu TCC {tcc && <Badge>{tcc.status}</Badge>}</h2>
      {mensagem && <Alert variant="success" onClose={() => setMensagem('')}>{mensagem}</Alert>}
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}
      <div className="row">
        <div className="col-lg-8">
          <Card title={tcc ? 'Editar TCC' : 'Cadastrar TCC'}>
            <Input label="Título" name="titulo" value={form.titulo} error={erros.titulo}
              onChange={(v) => setForm({ ...form, titulo: v })} />
            <TextArea label="Resumo" name="resumo" rows={4} value={form.resumo} error={erros.resumo}
              onChange={(v) => setForm({ ...form, resumo: v })} />
            <Input label="Palavras-chave" name="palavrasChave" value={form.palavrasChave} error={erros.palavrasChave}
              placeholder="Separadas por vírgula" onChange={(v) => setForm({ ...form, palavrasChave: v })} />
            <div className="row">
              <div className="col-md-6">
                <Select label="Orientador" name="orientadorId" value={form.orientadorId} error={erros.orientadorId}
                  options={opcoesProfessores} placeholder="Selecione..."
                  onChange={(v) => setForm({ ...form, orientadorId: v })} />
              </div>
              <div className="col-md-6">
                <Select label="Coorientador (opcional)" name="coorientadorId" value={form.coorientadorId}
                  error={erros.coorientadorId} options={opcoesProfessores} placeholder="Nenhum"
                  onChange={(v) => setForm({ ...form, coorientadorId: v })} />
              </div>
            </div>
            <Button onClick={salvar}>Salvar</Button>
          </Card>
        </div>
      </div>
    </>
  );
};
