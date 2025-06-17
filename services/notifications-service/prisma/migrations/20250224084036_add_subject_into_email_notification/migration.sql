/*
  Warnings:

  - Added the required column `subject` to the `EmailNotification` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "EmailNotification" ADD COLUMN     "subject" TEXT NOT NULL;
