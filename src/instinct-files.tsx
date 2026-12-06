/* بديل محلي لحزمة @instinct/files عشان اللعبة تشتغل بره منصة الملفات */
import React from 'react';

export function FileRouter({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}

export function FileButton({
    variant = 'primary',
    children,
    ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' }) {
    return (
        <button type="button" className={`isl-fbtn isl-fbtn-${variant}`} {...rest}>
            {children}
        </button>
    );
}

export function Facts({ items }: { items: { label: string; value: string }[] }) {
    return (
        <dl className="isl-facts">
            {items.map((i) => (
                <div className="isl-fact" key={i.label}>
                    <dt>{i.label}</dt>
                    <dd>{i.value}</dd>
                </div>
            ))}
        </dl>
    );
}
