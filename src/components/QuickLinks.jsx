import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';

function normalizeUrl(raw) {
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
}

function getHostname(url) {
    try {
        return new URL(url).hostname;
    } catch {
        return '';
    }
}

function LinkItem({ link, onRemove }) {
    const [imgFailed, setImgFailed] = useState(false);
    const hostname = getHostname(link.url);
    const faviconUrl = hostname
        ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=64`
        : '';
    const initial = (link.title || hostname || '?').charAt(0).toUpperCase();

    return (
        <div className="group relative">
            <a
                href={link.url}
                title={link.url}
                className="flex items-center gap-2 rounded-full border border-white/12 bg-zinc-950/50 px-3.5 py-2 text-xs font-medium text-zinc-200 shadow-md backdrop-blur-md hover:border-(--accent-color)/60 hover:bg-zinc-900/75 hover:text-white transition"
            >
                {faviconUrl && !imgFailed ? (
                    <img
                        src={faviconUrl}
                        alt=""
                        onError={() => setImgFailed(true)}
                        className="h-4 w-4 rounded-sm object-contain"
                    />
                ) : (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-(--accent-color)/25 text-[10px] font-bold text-(--accent-color)">
                        {initial}
                    </span>
                )}
                <span className="max-w-24 truncate">{link.title}</span>
            </a>

            <button
                type="button"
                onClick={(e) => {
                    e.preventDefault();
                    onRemove(link.id);
                }}
                aria-label={`Hapus ${link.title}`}
                className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-zinc-900 text-zinc-300 opacity-0 ring-1 ring-white/20 hover:bg-red-500 hover:text-white group-hover:opacity-100 transition"
            >
                <X className="h-2.5 w-2.5" />
            </button>
        </div>
    );
}

export default function QuickLinks({ links, onChangeLinks }) {
    const [isAdding, setIsAdding] = useState(false);
    const [title, setTitle] = useState('');
    const [url, setUrl] = useState('');

    const handleAdd = (e) => {
        e.preventDefault();
        const normalized = normalizeUrl(url);
        if (!normalized) return;

        const finalTitle = title.trim() || getHostname(normalized).replace(/^www\./, '') || 'Link';
        const next = [
            ...links,
            {
                id: `ql_${Date.now()}`,
                title: finalTitle,
                url: normalized,
            },
        ];
        onChangeLinks(next);
        setTitle('');
        setUrl('');
        setIsAdding(false);
    };

    const handleRemove = (id) => {
        onChangeLinks(links.filter((item) => item.id !== id));
    };

    return (
        <div className="mt-5 flex max-w-xl flex-col items-center px-4">
            <div className="flex flex-wrap items-center justify-center gap-2">
                {links.map((link) => (
                    <LinkItem key={link.id} link={link} onRemove={handleRemove} />
                ))}

                {links.length < 8 && (
                    <button
                        type="button"
                        onClick={() => setIsAdding((prev) => !prev)}
                        title="Tambah pintasan situs"
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-white/20 bg-zinc-950/40 text-zinc-300 backdrop-blur-md hover:border-(--accent-color) hover:text-(--accent-color) transition"
                    >
                        <Plus className="h-3.5 w-3.5" />
                    </button>
                )}
            </div>

            {isAdding && (
                <form
                    onSubmit={handleAdd}
                    className="mt-3 flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/15 bg-zinc-950/80 p-2.5 shadow-xl backdrop-blur-xl"
                >
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Nama (mis. GitHub)"
                        className="w-32 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-white placeholder-zinc-400 outline-none focus:border-(--accent-color)"
                    />
                    <input
                        type="text"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        placeholder="URL (github.com)"
                        required
                        className="w-44 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-white placeholder-zinc-400 outline-none focus:border-(--accent-color)"
                    />
                    <button
                        type="submit"
                        className="rounded-lg bg-(--accent-color) px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:opacity-90 transition"
                    >
                        Simpan
                    </button>
                </form>
            )}
        </div>
    );
}