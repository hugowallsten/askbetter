' Starts ASKmessy without a console window. Everything it prints goes to last-run.log next to this file.
Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = dir
logf = dir & "\last-run.log"
node = "node"
If sh.Run("cmd /c ""node -v > """ & logf & """ 2>&1""", 0, True) <> 0 Then
  If fso.FileExists("C:\Program Files\nodejs\node.exe") Then
    node = """C:\Program Files\nodejs\node.exe"""
  Else
    MsgBox "Node.js was not found. Install it from nodejs.org, then double-click ASKmessy.bat.", 48, "ASKmessy"
    WScript.Quit 1
  End If
End If
c = node & " server.js --app >> """ & logf & """ 2>&1"
sh.Run "cmd /c """ & c & """", 0, False
