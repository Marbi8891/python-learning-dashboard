"""Ruta Rust Engineer de la Academia de programación.

Itinerario planificado. El contenido se activa módulo a módulo cuando cada unidad cumple
los requisitos del generador: lecciones originales, quizzes, evaluación y proyecto.
Los recursos externos se enlazan; PLD no reproduce sus textos ni ejercicios.
"""

SKILLS = [
    {"id": "rust-toolchain", "title": "Entorno Rust y Cargo", "requires": []},
    {"id": "rust-fundamentals", "title": "Sintaxis y tipos de Rust", "requires": ["rust-toolchain"]},
    {"id": "rust-ownership", "title": "Ownership y borrowing", "requires": ["rust-fundamentals"]},
    {"id": "rust-data-modeling", "title": "Structs, enums y pattern matching", "requires": ["rust-ownership"]},
    {"id": "rust-abstractions", "title": "Traits, generics y errores", "requires": ["rust-data-modeling"]},
    {"id": "rust-testing", "title": "Colecciones, iteradores y testing", "requires": ["rust-abstractions"]},
    {"id": "rust-concurrency", "title": "Concurrencia y asincronía", "requires": ["rust-testing"]},
    {"id": "rust-backend", "title": "Servicios backend con Rust", "requires": ["rust-concurrency"]},
    {"id": "rust-python-interop", "title": "Interoperabilidad Rust y Python", "requires": ["rust-backend"]},
    {"id": "rust-engineering", "title": "Diseño de componentes Rust para NEXARO", "requires": ["rust-python-interop"]},
]

MODULES = [
    {"id": "rust-r01", "title": "Introducción y entorno Rust", "status": "planned", "requires": [], "summary": "Instalación con rustup, compilador rustc, Cargo, estructura de un crate y primer programa."},
    {"id": "rust-r02", "title": "Variables, tipos y funciones", "status": "planned", "requires": ["rust-r01"], "summary": "Inmutabilidad, shadowing, tipos escalares y compuestos, funciones, control de flujo y módulos."},
    {"id": "rust-r03", "title": "Ownership, borrowing y lifetimes", "status": "planned", "requires": ["rust-r02"], "summary": "Move, Copy, referencias compartidas y mutables, slices y reglas de lifetimes."},
    {"id": "rust-r04", "title": "Structs, enums y pattern matching", "status": "planned", "requires": ["rust-r03"], "summary": "Modelado de dominio con structs, enums, métodos, match y Option."},
    {"id": "rust-r05", "title": "Traits, generics y gestión de errores", "status": "planned", "requires": ["rust-r04"], "summary": "Abstracciones reutilizables, traits, generics, Result, propagación de errores y lifetimes en APIs."},
    {"id": "rust-r06", "title": "Colecciones, iteradores y testing", "status": "planned", "requires": ["rust-r05"], "summary": "Vec, HashMap, iteradores, closures, tests unitarios e integración."},
    {"id": "rust-r07", "title": "Concurrencia y programación asíncrona", "status": "planned", "requires": ["rust-r06"], "summary": "Threads, canales, Send, Sync, async, await y tareas."},
    {"id": "rust-r08", "title": "Backend con Tokio y Axum", "status": "planned", "requires": ["rust-r07"], "summary": "Servicios HTTP, handlers, estado compartido, validación, observabilidad y pruebas."},
    {"id": "rust-r09", "title": "Interoperabilidad Rust + Python", "status": "planned", "requires": ["rust-r08"], "summary": "Límites FFI, PyO3, maturin, empaquetado y medición antes de optimizar."},
    {"id": "rust-r10", "title": "Proyecto NEXARO Rust Engine", "status": "planned", "requires": ["rust-r09"], "summary": "Diseño de un componente Rust acotado, integrado con los servicios Python existentes y con contratos verificables."},
]

ROADMAP = {
    "id": "rust-engineer",
    "title": "Rust Engineer",
    "status": "planned",
    "summary": "Aprende Rust desde Cargo y ownership hasta servicios backend e interoperabilidad con Python, con un proyecto final aplicado a NEXARO.",
    "modules": [m["id"] for m in MODULES],
}
