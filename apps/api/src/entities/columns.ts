import { CreateDateColumn, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";

/** Common column decorators so every entity uses the same types. */
export const UuidPk = () => PrimaryGeneratedColumn("uuid");
export const CreatedAt = () => CreateDateColumn({ name: "created_at", type: "timestamptz" });
export const UpdatedAt = () => UpdateDateColumn({ name: "updated_at", type: "timestamptz" });
