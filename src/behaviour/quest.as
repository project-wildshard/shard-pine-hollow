import {Signal,Field,Channel,Read,Do} from './generated/pineQuest';
// HOST-AUDIT HA19 (lane quest-wasm): Pine's quest chain, what each finished step does. The engine asks the signal the
// quest table's step decision names for a talk or a follow, lending the flags it reads; `accept` answered non-zero
// commits that step's rewards from the table (life's channel: the module has none to spare). The miller pays once, after his errand is thanked for; following the
// stag always counts.
@inline function on(id:i32):bool{return Read.field(0,id)!=0;}
export function onSignal(signal:i32,_value:f64,_source:i32):void{
 if(signal==Signal.talkMiller){Do.channel(Channel.accept,on(Field.thanked)&&!on(Field.paid)?1:0);return;}
 if(signal==Signal.followStag){Do.channel(Channel.accept,1);return;}
 unreachable();
}
