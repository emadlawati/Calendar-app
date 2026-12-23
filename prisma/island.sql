-- CreateTable
CREATE TABLE "IslandState" (
    "coupleId" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "stars" INTEGER NOT NULL DEFAULT 0,
    "openedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revealedAt" TIMESTAMP(3),
    "family" JSONB NOT NULL DEFAULT '{}',
    "home" JSONB NOT NULL DEFAULT '{}',
    "bricks" INTEGER NOT NULL DEFAULT 6,
    "renovation" JSONB NOT NULL DEFAULT '{}',
    "farm" JSONB NOT NULL DEFAULT '{}',
    "play" JSONB NOT NULL DEFAULT '{}',
    "extras" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "IslandState_pkey" PRIMARY KEY ("coupleId")
);

-- CreateTable
CREATE TABLE "IslandPlayer" (
    "coupleId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "name" TEXT,
    "species" TEXT NOT NULL DEFAULT 'cat',
    "color" TEXT NOT NULL DEFAULT 'cream',
    "look" JSONB NOT NULL DEFAULT '{}',
    "pearls" INTEGER NOT NULL DEFAULT 30,
    "equipped" JSONB NOT NULL DEFAULT '{}',
    "shellsDay" TEXT,
    "shells" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "giftDay" TEXT,
    "habits" JSONB NOT NULL DEFAULT '{}',
    "mailSeen" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "parcelSeen" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IslandPlayer_pkey" PRIMARY KEY ("coupleId","role")
);

-- CreateTable
CREATE TABLE "IslandOwned" (
    "coupleId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "item" TEXT NOT NULL,

    CONSTRAINT "IslandOwned_pkey" PRIMARY KEY ("coupleId","role","item")
);

-- CreateTable
CREATE TABLE "IslandReward" (
    "taskId" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "role" TEXT,
    "amount" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IslandReward_pkey" PRIMARY KEY ("taskId")
);

-- CreateTable
CREATE TABLE "IslandMail" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "recipient" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "body" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IslandMail_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "IslandReward_coupleId_createdAt_idx" ON "IslandReward"("coupleId", "createdAt");

-- CreateIndex
CREATE INDEX "IslandMail_coupleId_recipient_createdAt_idx" ON "IslandMail"("coupleId", "recipient", "createdAt");

-- AddForeignKey
ALTER TABLE "IslandState" ADD CONSTRAINT "IslandState_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IslandPlayer" ADD CONSTRAINT "IslandPlayer_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IslandOwned" ADD CONSTRAINT "IslandOwned_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IslandReward" ADD CONSTRAINT "IslandReward_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IslandReward" ADD CONSTRAINT "IslandReward_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IslandMail" ADD CONSTRAINT "IslandMail_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE CASCADE ON UPDATE CASCADE;

