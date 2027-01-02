using System;using System.IO;using System.Linq;using System.Text;using CodeWalker.GameFiles;
class P{
 static void Xml(string name,byte[] d,string od,RpfFileEntry e){
  try{ string x=null; var tex=Path.Combine(od,Path.GetFileNameWithoutExtension(name)+"_tex"); 
   if(name.EndsWith(".yft")){var y=new YftFile();if(e!=null)y.Load(d,e);else y.Load(d);Directory.CreateDirectory(tex);x=YftXml.GetXml(y,tex);}
   else if(name.EndsWith(".ytd")){var y=new YtdFile();if(e!=null)y.Load(d,e);else y.Load(d);Directory.CreateDirectory(tex);x=YtdXml.GetXml(y,tex);}
   File.WriteAllText(Path.Combine(od,name+".xml"),x);Console.WriteLine("  OK "+name+" "+x.Length);
  }catch(Exception ex){Console.WriteLine("  ERR "+name+" "+ex.GetType().Name+" "+ex.Message+"\n"+ex.StackTrace?.Split('\n').FirstOrDefault());}}
 static void Main(string[] a){
  Encoding.RegisterProvider(CodePagesEncodingProvider.Instance);
  var src=a[0];var od=a[1];var ls=a.Length>2;Directory.CreateDirectory(od);
  if(src.EndsWith(".rpf")){var r=new RpfFile(src,Path.GetFileName(src));r.ScanStructure(s=>{},s=>Console.WriteLine("scan err "+s));if(r.LastException!=null)Console.WriteLine(r.LastException);
   void W(RpfFile f){foreach(var e in f.AllEntries){if(e is RpfFileEntry fe){Console.WriteLine($"{fe.GetFileSize(),10} {fe.IsEncrypted} {fe.Path}");if(ls||e.NameLower.EndsWith(".rpf"))continue;
     try{var d=f.ExtractFile(fe);if(d==null){Console.WriteLine("  null");continue;}var n=e.NameLower;if(n.EndsWith(".yft")||n.EndsWith(".ytd"))Xml(n,d,od,fe);else File.WriteAllBytes(Path.Combine(od,n),d);}catch(Exception ex){Console.WriteLine("  ERR "+ex.Message);}}}
    if(f.Children!=null)foreach(var c in f.Children)W(c);}
   W(r);
  }else Xml(Path.GetFileName(src).ToLower(),File.ReadAllBytes(src),od,null);
 }}
