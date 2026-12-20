-- CreateTable
CREATE TABLE "Agent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "skills" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Request" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "priority" INTEGER NOT NULL,
    "skill" TEXT NOT NULL,
    "effortPoints" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL,
    "assignedAgentId" TEXT,
    "unassignedReason" TEXT,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Request_assignedAgentId_fkey" FOREIGN KEY ("assignedAgentId") REFERENCES "Agent" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Request_assignedAgentId_idx" ON "Request"("assignedAgentId");

-- CreateIndex
CREATE INDEX "Request_priority_createdAt_id_idx" ON "Request"("priority", "createdAt", "id");
