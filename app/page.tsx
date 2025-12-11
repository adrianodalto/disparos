
'use client';

import { useEffect, useState } from 'react';

// Define types locally or import if available to avoid 'any'
interface CampaignStats {
    total: number;
    pending: number;
    sent: number;
    delivered: number;
    read: number;
    failed: number;
    opt_out: number;
}

interface ContactPreview {
    phone_e164: string;
    nome: string;
    caminho_template: string;
    consentimento: boolean;
}

export default function Home() {
    const [file, setFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [broadcasting, setBroadcasting] = useState(false);
    const [stats, setStats] = useState<CampaignStats | null>(null);
    const [preview, setPreview] = useState<ContactPreview[]>([]);
    const [message, setMessage] = useState('');

    const fetchStats = async () => {
        try {
            const res = await fetch('/api/campaign/stats');
            const data = await res.json();
            setStats(data);
        } catch (e) {
            console.error(e);
        }
    };

    useEffect(() => {
        fetchStats();
        const interval = setInterval(fetchStats, 2000);
        return () => clearInterval(interval);
    }, []);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
        }
    };

    const handleUpload = async () => {
        if (!file) return;
        setUploading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await fetch('/api/campaign/upload', {
                method: 'POST',
                body: formData
            });
            const data = await res.json();
            if (res.ok) {
                setMessage(`Sucesso! ${data.count} contatos carregados.`);
                setPreview(data.preview);
                await fetchStats();
            } else {
                setMessage(`Erro: ${data.error}`);
            }
        } catch (e: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
            setMessage(`Falha no upload: ${e.message}`);
        } finally {
            setUploading(false);
        }
    };

    const handleStart = async () => {
        if (!confirm('Tem certeza que deseja iniciar o disparo? Verifique se os templates estão aprovados.')) return;

        setBroadcasting(true);
        try {
            const res = await fetch('/api/campaign/start', { method: 'POST' });
            const data = await res.json();
            setMessage(data.message || 'Campanha iniciada');
        } catch (e: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
            setMessage(`Falha ao iniciar: ${e.message}`);
        }
    };

    return (
        <main className="container">
            <header className="header">
                <h1>📢 Disparos WhatsApp</h1>
                <p>Sistema de Gestão de Campanhas</p>
            </header>

            <div className="grid">
                {/* Upload Section */}
                <div className="card">
                    <h2>1. Carregar Contatos</h2>
                    <div className="form-group">
                        <input
                            type="file"
                            accept=".xlsx, .csv"
                            onChange={handleFileChange}
                            disabled={uploading || broadcasting}
                        />
                        <button
                            onClick={handleUpload}
                            disabled={!file || uploading || broadcasting}
                            className="btn btn-primary"
                        >
                            {uploading ? 'Carregando...' : 'Carregar e Validar'}
                        </button>
                    </div>
                    {message && <div className="alert">{message}</div>}
                </div>

                {/* Stats Section */}
                <div className="card stats-card">
                    <h2>2. Status da Campanha</h2>
                    {stats ? (
                        <div className="stats-grid">
                            <div className="stat-item">
                                <span className="stat-value">{stats.total}</span>
                                <span className="stat-label">Total</span>
                            </div>
                            <div className="stat-item pending">
                                <span className="stat-value">{stats.pending}</span>
                                <span className="stat-label">Pendente</span>
                            </div>
                            <div className="stat-item sent">
                                <span className="stat-value">{stats.sent}</span>
                                <span className="stat-label">Enviado</span>
                            </div>
                            <div className="stat-item delivered">
                                <span className="stat-value">{stats.delivered}</span>
                                <span className="stat-label">Entregue</span>
                            </div>
                            <div className="stat-item read">
                                <span className="stat-value">{stats.read}</span>
                                <span className="stat-label">Lido</span>
                            </div>
                            <div className="stat-item failed">
                                <span className="stat-value">{stats.failed}</span>
                                <span className="stat-label">Falha</span>
                            </div>
                            <div className="stat-item optout">
                                <span className="stat-value">{stats.opt_out}</span>
                                <span className="stat-label">Opt-Out</span>
                            </div>
                        </div>
                    ) : (
                        <p>Carregando métricas...</p>
                    )}

                    <div className="actions">
                        <button
                            onClick={handleStart}
                            disabled={!stats || stats.total === 0 || stats.pending === 0}
                            className="btn btn-success"
                        >
                            🚀 Iniciar Disparo
                        </button>
                    </div>
                </div>
            </div>

            {/* Preview Section */}
            {preview.length > 0 && (
                <div className="card">
                    <h3>Pré-visualização (Primeiros 5)</h3>
                    <div className="table-responsive">
                        <table>
                            <thead>
                                <tr>
                                    <th>Telefone</th>
                                    <th>Nome</th>
                                    <th>Template</th>
                                    <th>Consentimento</th>
                                </tr>
                            </thead>
                            <tbody>
                                {preview.map((c, i) => (
                                    <tr key={i}>
                                        <td>{c.phone_e164}</td>
                                        <td>{c.nome}</td>
                                        <td>{c.caminho_template}</td>
                                        <td>{c.consentimento ? '✅' : '❌'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </main>
    );
}
