import React, { useEffect, useRef } from 'react';

interface Shard {
    x: number;
    y: number;
    vx: number;
    vy: number;
    rotation: number;
    rotationSpeed: number;
    size: number;
    opacity: number;
    shape: number[]; // Triangle vertices
}

import { useTheme } from '../contextos/ContextoTema';

const FondoAnimado: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const shardsRef = useRef<Shard[]>([]);
    const mouseRef = useRef({ x: 0, y: 0 });
    const animationFrameRef = useRef<number>(0);
    const { theme } = useTheme();

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Set canvas size
        const resizeCanvas = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        };
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        // Create random triangle shape
        const createTriangle = (size: number): number[] => {
            const angle1 = Math.random() * Math.PI * 2;
            const angle2 = angle1 + (Math.PI * 2 / 3) + (Math.random() - 0.5) * 0.5;
            const angle3 = angle2 + (Math.PI * 2 / 3) + (Math.random() - 0.5) * 0.5;

            return [
                Math.cos(angle1) * size, Math.sin(angle1) * size,
                Math.cos(angle2) * size, Math.sin(angle2) * size,
                Math.cos(angle3) * size, Math.sin(angle3) * size,
            ];
        };

        // Initialize shards (fragments)
        const shardCount = 80;
        shardsRef.current = Array.from({ length: shardCount }, () => ({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            vx: (Math.random() - 0.5) * 2,
            vy: (Math.random() - 0.5) * 2,
            rotation: Math.random() * Math.PI * 2,
            rotationSpeed: (Math.random() - 0.5) * 0.05,
            size: Math.random() * 15 + 5,
            opacity: Math.random() * 0.4 + 0.2,
            shape: createTriangle(Math.random() * 15 + 5),
        }));

        // Mouse move handler
        const handleMouseMove = (e: MouseEvent) => {
            mouseRef.current = { x: e.clientX, y: e.clientY };
        };
        window.addEventListener('mousemove', handleMouseMove);

        // Animation loop
        const animate = () => {
            if (!ctx || !canvas) return;

            ctx.clearRect(0, 0, canvas.width, canvas.height);

            shardsRef.current.forEach((shard) => {
                // Mouse interaction - shards flee from cursor
                const dx = mouseRef.current.x - shard.x;
                const dy = mouseRef.current.y - shard.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                const maxDistance = 200;

                if (distance < maxDistance) {
                    const force = (maxDistance - distance) / maxDistance;
                    shard.vx -= (dx / distance) * force * 0.5;
                    shard.vy -= (dy / distance) * force * 0.5;
                }

                // Update position
                shard.x += shard.vx;
                shard.y += shard.vy;
                shard.rotation += shard.rotationSpeed;

                // Damping
                shard.vx *= 0.99;
                shard.vy *= 0.99;

                // Boundary check with wrapping
                if (shard.x < -50) shard.x = canvas.width + 50;
                if (shard.x > canvas.width + 50) shard.x = -50;
                if (shard.y < -50) shard.y = canvas.height + 50;
                if (shard.y > canvas.height + 50) shard.y = -50;

                // Draw shard (triangle/fragment)
                ctx.save();
                ctx.translate(shard.x, shard.y);
                ctx.rotate(shard.rotation);

                ctx.beginPath();
                ctx.moveTo(shard.shape[0], shard.shape[1]);
                ctx.lineTo(shard.shape[2], shard.shape[3]);
                ctx.lineTo(shard.shape[4], shard.shape[5]);
                ctx.closePath();

                // Fill with gradient for depth
                const gradient = ctx.createLinearGradient(-shard.size, -shard.size, shard.size, shard.size);

                if (theme === 'dark') {
                    gradient.addColorStop(0, `rgba(203, 213, 225, ${shard.opacity})`);
                    gradient.addColorStop(1, `rgba(148, 163, 184, ${shard.opacity * 0.5})`);
                    ctx.strokeStyle = `rgba(226, 232, 240, ${shard.opacity * 0.3})`;
                } else {
                    // Darker colors for light mode (slate-500 to slate-600)
                    gradient.addColorStop(0, `rgba(100, 116, 139, ${shard.opacity})`);
                    gradient.addColorStop(1, `rgba(71, 85, 105, ${shard.opacity * 0.5})`);
                    ctx.strokeStyle = `rgba(51, 65, 85, ${shard.opacity * 0.3})`;
                }

                ctx.fillStyle = gradient;
                ctx.fill();

                // Stroke for definition
                ctx.lineWidth = 1;
                ctx.stroke();

                ctx.restore();
            });

            animationFrameRef.current = requestAnimationFrame(animate);
        };

        animate();

        return () => {
            window.removeEventListener('resize', resizeCanvas);
            window.removeEventListener('mousemove', handleMouseMove);
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
            }
        };
    }, [theme]); // Re-run when theme changes

    return (
        <canvas
            ref={canvasRef}
            className="fixed inset-0 pointer-events-none z-0"
            style={{ opacity: 0.5 }}
        />
    );
};

export default FondoAnimado;
