import React, { useState } from 'react';
import { X, FileJson, FileText, FileSpreadsheet, Printer, Download } from 'lucide-react';
import { useChat } from '../../context/ChatContext';
import './ExportModal.css';

export default function ExportModal({ onClose }) {
    const { state } = useChat();
    const [isExporting, setIsExporting] = useState(false);

    // Helper to trigger download
    const downloadFile = (content, filename, type) => {
        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    // 1. Export JSON
    const exportJSON = () => {
        setIsExporting(true);
        try {
            const data = {
                chatInfo: state.chatInfo,
                participants: state.participants,
                messages: state.messages
            };
            const json = JSON.stringify(data, null, 2);
            downloadFile(json, `chatvault-backup-${Date.now()}.json`, 'application/json');
        } catch (err) {
            console.error(err);
            alert('Export failed');
        }
        setIsExporting(false);
    };

    // 2. Export CSV
    const exportCSV = () => {
        setIsExporting(true);
        try {
            const headers = ['Date', 'Time', 'Sender', 'Message'];
            const rows = state.messages.map(msg => {
                const date = msg.timestamp ? new Date(msg.timestamp).toLocaleDateString() : '';
                const time = msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString() : '';
                // Escape quotes for CSV safety
                const safeContent = `"${(msg.content || '').replace(/"/g, '""')}"`;
                const safeSender = `"${(msg.sender || '').replace(/"/g, '""')}"`;
                return [date, time, safeSender, safeContent].join(',');
            });

            const csvContent = [headers.join(','), ...rows].join('\n');
            downloadFile(csvContent, `chat-export-${Date.now()}.csv`, 'text/csv');
        } catch (err) {
            console.error(err);
            alert('Export failed');
        }
        setIsExporting(false);
    };

    // 3. Export Text
    const exportTXT = () => {
        setIsExporting(true);
        try {
            const lines = state.messages.map(msg => {
                const time = msg.timestamp ? new Date(msg.timestamp).toLocaleString() : '';
                return `[${time}] ${msg.sender}: ${msg.content}`;
            });
            downloadFile(lines.join('\n\n'), `chat-log-${Date.now()}.txt`, 'text/plain');
        } catch (err) {
            console.error(err);
            alert('Export failed');
        }
        setIsExporting(false);
    };

    // 4. Export Printable HTML (PDF)
    const exportHTML = () => {
        setIsExporting(true);
        try {
            const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>${state.chatInfo.title || 'Chat Export'}</title>
    <style>
        body { font-family: system-ui, -apple-system, sans-serif; line-height: 1.5; color: #333; max-width: 800px; margin: 0 auto; padding: 20px; }
        .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #eee; padding-bottom: 20px; }
        .stats { font-size: 0.9em; color: #666; margin-bottom: 30px; }
        .message { margin-bottom: 15px; padding: 10px; border-radius: 8px; background: #f9f9f9; page-break-inside: avoid; }
        .meta { font-size: 0.8em; color: #888; margin-bottom: 4px; display: flex; justify-content: space-between; }
        .sender { font-weight: bold; color: #2563eb; }
        .content { white-space: pre-wrap; word-wrap: break-word; }
        .system { text-align: center; font-style: italic; color: #888; background: none; }
        @media print { body { padding: 0; } }
    </style>
</head>
<body>
    <div class="header">
        <h1>${state.chatInfo.title || 'Chat History'}</h1>
        <div class="stats">
            Exported on ${new Date().toLocaleString()} | 
            Total Messages: ${state.messages.length.toLocaleString()}
        </div>
    </div>
    <div class="chat-container">
        ${state.messages.map(msg => `
            <div class="message ${msg.isSystem ? 'system' : ''}">
                ${!msg.isSystem ? `
                <div class="meta">
                    <span class="sender">${msg.sender}</span>
                    <span class="time">${msg.timestamp ? new Date(msg.timestamp).toLocaleString() : ''}</span>
                </div>
                ` : ''}
                <div class="content">${(msg.content || '').replace(/</g, '&lt;')}</div>
            </div>
        `).join('')}
    </div>
</body>
</html>`;
            downloadFile(htmlContent, `chat-printable-${Date.now()}.html`, 'text/html');
        } catch (err) {
            console.error(err);
            alert('Export failed');
        }
        setIsExporting(false);
    };

    return (
        <div className="export-overlay" onClick={onClose}>
            <div className="export-modal" onClick={e => e.stopPropagation()}>
                <header className="export-header">
                    <h2>📤 Export Chat</h2>
                    <button className="close-btn" onClick={onClose}>
                        <X size={24} />
                    </button>
                </header>

                <div className="export-content">
                    <p className="export-desc">
                        Download your full chat history in your preferred format.
                    </p>

                    <div className="export-options">
                        <button className="export-btn" onClick={exportCSV} disabled={isExporting}>
                            <FileSpreadsheet className="icon" />
                            <div className="btn-info">
                                <span className="label">CSV (Excel)</span>
                                <span className="desc">Spreadsheet compatible format</span>
                            </div>
                            <Download size={16} />
                        </button>

                        <button className="export-btn" onClick={exportTXT} disabled={isExporting}>
                            <FileText className="icon" />
                            <div className="btn-info">
                                <span className="label">Text File (TXT)</span>
                                <span className="desc">Simple readable log</span>
                            </div>
                            <Download size={16} />
                        </button>

                        <button className="export-btn" onClick={exportHTML} disabled={isExporting}>
                            <Printer className="icon" />
                            <div className="btn-info">
                                <span className="label">Printable HTML</span>
                                <span className="desc">Visual layout, best for Print to PDF</span>
                            </div>
                            <Download size={16} />
                        </button>

                        <button className="export-btn" onClick={exportJSON} disabled={isExporting}>
                            <FileJson className="icon" />
                            <div className="btn-info">
                                <span className="label">JSON Backup</span>
                                <span className="desc">Raw data for developers</span>
                            </div>
                            <Download size={16} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
