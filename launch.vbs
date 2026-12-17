' Starts ASKmessy without a console window and shows a message if it does not come up.
' Everything the app prints goes to last-run.log next to this file.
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

up = False
For i = 1 To 15
  WScript.Sleep 1000
  For p = 4747 To 4756
    On Error Resume Next
    Set x = CreateObject("MSXML2.ServerXMLHTTP.6.0")
    x.setTimeouts 300, 300, 600, 600
    x.open "GET", "http://127.0.0.1:" & p & "/api/pending", False
    x.send
    If Err.Number = 0 Then
      If InStr(x.responseText, """askmessy""") > 0 Then up = True
    End If
    Err.Clear
    On Error GoTo 0
    If up Then Exit For
  Next
  If up Then Exit For
Next

If Not up Then
  tail = ""
  If fso.FileExists(logf) Then
    Set f = fso.OpenTextFile(logf, 1)
    If Not f.AtEndOfStream Then tail = f.ReadAll
    f.Close
    If Len(tail) > 1200 Then tail = "..." & Right(tail, 1200)
  End If
  MsgBox "ASKmessy did not start." & vbCrLf & vbCrLf & tail & vbCrLf & "(Full log: " & logf & ")", 48, "ASKmessy"
End If
