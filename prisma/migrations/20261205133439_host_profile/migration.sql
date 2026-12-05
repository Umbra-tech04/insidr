-- CreateTable
CREATE TABLE "HostPhoto" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "hostId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    CONSTRAINT "HostPhoto_hostId_fkey" FOREIGN KEY ("hostId") REFERENCES "Host" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Host" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "bio" TEXT NOT NULL DEFAULT '',
    "tagline" TEXT NOT NULL DEFAULT '',
    "answers" TEXT NOT NULL DEFAULT '[]',
    "languages" TEXT NOT NULL DEFAULT '',
    "photoUrl" TEXT,
    "bufferMinutes" INTEGER NOT NULL DEFAULT 30,
    "isFounder" BOOLEAN NOT NULL DEFAULT false,
    "plan" TEXT NOT NULL DEFAULT 'STANDARD',
    "licensedGuide" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_Host" ("bio", "bufferMinutes", "createdAt", "email", "id", "isFounder", "languages", "licensedGuide", "name", "passwordHash", "phone", "photoUrl", "plan") SELECT "bio", "bufferMinutes", "createdAt", "email", "id", "isFounder", "languages", "licensedGuide", "name", "passwordHash", "phone", "photoUrl", "plan" FROM "Host";
DROP TABLE "Host";
ALTER TABLE "new_Host" RENAME TO "Host";
CREATE UNIQUE INDEX "Host_email_key" ON "Host"("email");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "HostPhoto_hostId_order_idx" ON "HostPhoto"("hostId", "order");
