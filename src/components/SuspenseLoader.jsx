import React, { Suspense } from 'react';

export default function SuspenseLoader({ children }) {
    return (
        <Suspense fallback={
            <div style={{ display: 'flex', justifyContent: 'center', padding: '20px', color: 'var(--text-secondary)' }}>
                Loading...
            </div>
        }>
            {children}
        </Suspense>
    );
}
