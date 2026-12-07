package com.Platinum.Asixstore.Config;

import org.hibernate.dialect.PostgreSQL10Dialect;
import org.hibernate.type.descriptor.sql.LongVarbinaryTypeDescriptor;
import org.hibernate.type.descriptor.sql.SqlTypeDescriptor;

import java.sql.Types;

/** Menyimpan foto (@Lob byte[]) sebagai bytea. Bawaan Hibernate memakai large object (oid) yang tidak cocok dengan view dan pooler. */
public class PostgresBytea extends PostgreSQL10Dialect {
    public PostgresBytea() {
        registerColumnType(Types.BLOB, "bytea");
    }

    @Override
    public SqlTypeDescriptor remapSqlTypeDescriptor(SqlTypeDescriptor sqlTypeDescriptor) {
        if (sqlTypeDescriptor.getSqlType() == Types.BLOB) return LongVarbinaryTypeDescriptor.INSTANCE;
        return super.remapSqlTypeDescriptor(sqlTypeDescriptor);
    }
}
