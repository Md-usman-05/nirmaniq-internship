import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export enum UserRole {
  SA = 'SA',
  TA = 'TA',
  PD = 'PD',
  CXO = 'CXO',
  PM = 'PM',
  PE = 'PE',
  SE = 'SE',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ unique: true })
  email: string;

  @Column()
  passwordHash: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.SE,
  })
  role: UserRole;

  @CreateDateColumn()
  createdAt: Date;
}