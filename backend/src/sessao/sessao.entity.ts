import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Usuario } from '../usuarios/entities/usuario.entity';

@Entity('sessoes')
export class Sessao {
  @PrimaryColumn('varchar', { length: 64 })
  token: string;

  @Column('varchar')
  usuarioId: string;

  @ManyToOne(() => Usuario, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'usuarioId' })
  usuario: Usuario;

  @Column('timestamptz')
  expiraEm: Date;
}
