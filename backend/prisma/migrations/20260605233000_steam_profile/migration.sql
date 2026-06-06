ALTER TABLE "User"
ADD COLUMN "nickname" TEXT,
ADD COLUMN "nicknameKey" TEXT,
ADD COLUMN "bannerUrl" TEXT,
ADD COLUMN "profileDescription" TEXT,
ADD COLUMN "accountLevel" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN "experience" INTEGER NOT NULL DEFAULT 0;

UPDATE "User"
SET
  "nickname" = COALESCE(NULLIF("firstName", ''), split_part("email", '@', 1)),
  "nicknameKey" = regexp_replace(lower(COALESCE(NULLIF("firstName", ''), split_part("email", '@', 1))), '[^a-z0-9]', '', 'g')
WHERE "nickname" IS NULL;

UPDATE "User"
SET "nicknameKey" = "id"
WHERE "nicknameKey" IS NULL OR length("nicknameKey") < 3;

ALTER TABLE "User"
ALTER COLUMN "nickname" SET NOT NULL,
ALTER COLUMN "nicknameKey" SET NOT NULL,
ALTER COLUMN "firstName" SET DEFAULT '',
ALTER COLUMN "lastName" SET DEFAULT '',
ALTER COLUMN "birthDate" DROP NOT NULL;

CREATE UNIQUE INDEX "User_nickname_key" ON "User"("nickname");
CREATE UNIQUE INDEX "User_nicknameKey_key" ON "User"("nicknameKey");
