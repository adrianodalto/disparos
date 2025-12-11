
import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
    title: 'Disparos WhatsApp',
    description: 'Sistema de Gestão de Campanhas',
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="pt-BR">
            <body>{children}</body>
        </html>
    )
}
