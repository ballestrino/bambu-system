-- Panda propone crear y cambiar productos y paquetes. Aditiva: dos tipos de
-- propuesta nuevos, no toca filas existentes.
-- AlterEnum
ALTER TYPE "AgentProposalKind" ADD VALUE 'SAVE_PRODUCT';
ALTER TYPE "AgentProposalKind" ADD VALUE 'SAVE_PACKAGE';
