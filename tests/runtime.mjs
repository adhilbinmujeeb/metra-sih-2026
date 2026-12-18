import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
const sqlite=new DatabaseSync(':memory:');
for(const file of readdirSync(new URL('../drizzle/',import.meta.url)).filter(x=>x.endsWith('.sql')).sort())sqlite.exec(readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8'));
class Statement{
 constructor(sql){this.sql=sql;this.params=[];}
 bind(...params){this.params=params;return this;}
 async first(column){const row=sqlite.prepare(this.sql).get(...this.params);return column?row?.[column]??null:row??null;}
 async all(){return {success:true,results:sqlite.prepare(this.sql).all(...this.params)};}
 async run(){const result=sqlite.prepare(this.sql).run(...this.params);return {success:true,meta:{changes:Number(result.changes),last_row_id:Number(result.lastInsertRowid)}};}
}
const files=new Map();
export const env={DB:{prepare(sql){return new Statement(sql);},async batch(statements){sqlite.exec('BEGIN');try{const results=[];for(const statement of statements)results.push(await statement.run());sqlite.exec('COMMIT');return results;}catch(e){sqlite.exec('ROLLBACK');throw e;}}},BUCKET:{async put(key,bytes,metadata){files.set(key,{bytes,metadata});},async get(key){const item=files.get(key);return item?{body:new Blob([item.bytes]).stream()}:null;},async delete(key){files.delete(key);}}};
