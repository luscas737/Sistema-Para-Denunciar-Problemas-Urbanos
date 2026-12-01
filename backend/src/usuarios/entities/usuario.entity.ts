import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, TableInheritance, UpdateDateColumn } from 'typeorm';
import { TipoUsuario } from '../../common/tipos-usuario';

@Entity('usuarios')
@TableInheritance({ column: { type: 'varchar', name: 'tipo' } })
export class Usuario {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('varchar', { length: 120 })
  nome: string;

  @Column('varchar', { length: 160, unique: true })
  email: string;

  @Column('varchar', { length: 20, nullable: true })
  telefone: string | null;

  /**
   * Hash da senha gerado com Argon2.
   * Nunca deve ser exposto em nenhuma resposta da API (DTOs de resposta
   * não incluem este campo e o mapper nunca o copia).
   */
  @Column('varchar', { nullable: true, select: false })
  senhaHash: string | null;

  @Column('boolean', { default: true })
  ativo: boolean;

  @CreateDateColumn()
  criadoEm: Date;

  @UpdateDateColumn()
  atualizadoEm: Date;
}
