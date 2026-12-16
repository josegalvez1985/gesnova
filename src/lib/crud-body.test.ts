import { describe, expect, it } from "vitest";
import { armarCuerpo } from "./crud-body";
import type { Field } from "@/components/app/CrudPage";
import type { Row } from "./queries";

const fields: Field[] = [
  { key: "nombre", label: "Nombre", required: true },
  { key: "telefono", label: "Teléfono", nullable: true },
  { key: "cliente_id", label: "Cliente", type: "select", required: true, optionsFrom: { ruta: "/clientes", label: "nombre" } },
  { key: "tecnico_id", label: "Técnico", type: "select", nullable: true, optionsFrom: { ruta: "/tecnicos", label: "nombre" } },
  { key: "monto", label: "Monto", type: "number" },
  { key: "estado", label: "Estado", type: "select", options: ["Abierta", "Cerrada"] },
  { key: "fecha_prevista", label: "Prevista", type: "date", nullable: true },
];
const vacio = { nombre: "", telefono: "", cliente_id: "", tecnico_id: "", monto: "", estado: "Abierta", fecha_prevista: "" };

describe("armarCuerpo", () => {
  it("al crear omite los opcionales vacíos y convierte tipos", () => {
    const body = armarCuerpo(fields, { ...vacio, nombre: " Ana ", cliente_id: "5", monto: "1500,50" }, null);
    expect(body).toEqual({ nombre: "Ana", cliente_id: 5, monto: 1500.5, estado: "Abierta" });
  });

  it("al editar envía solo lo que cambió y vacía los nullable con null", () => {
    const row: Row = { id: 1, nombre: "Ana", telefono: "123", cliente_id: 5, tecnico_id: 3, monto: 10, estado: "Abierta", fecha_prevista: "2026-12-22" };
    const data = { nombre: "Ana", telefono: "", cliente_id: "5", tecnico_id: "", monto: "10", estado: "Cerrada", fecha_prevista: "2026-12-22" };
    expect(armarCuerpo(fields, data, row)).toEqual({ telefono: null, tecnico_id: null, estado: "Cerrada" });
  });

  it("sin cambios devuelve un cuerpo vacío", () => {
    const row: Row = { id: 1, nombre: "Ana", telefono: null, cliente_id: 5, tecnico_id: null, monto: 0, estado: "Abierta", fecha_prevista: null };
    const data = { nombre: "Ana", telefono: "", cliente_id: "5", tecnico_id: "", monto: "0", estado: "Abierta", fecha_prevista: "" };
    expect(armarCuerpo(fields, data, row)).toEqual({});
  });
});
