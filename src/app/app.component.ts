import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  navigate(){
    const html="<!DOCTYPE html><html> <head>    <meta name=\"referrer\" content=\"http://uat.sunsmarteapp.sunlife.com.hk/\"></head> <body>    <form action='https://uat.sunvisual.sunlife.com.hk/sunvisual/?locale=en&version=v8' id='TheForm' method='post'>        <input type='hidden' name='svToken'            value='eyJhbGciOiJIUzI1NiJ9.eyJqdGkiOiIyNWI4NWMwYi0yNGI2LTQ4YjEtOTRhOC02YjkzYTYxMTM3NjgiLCJpc3MiOiJzdW5saWZlIiwiYXVkIjoic3VudmlzdWFsIiwic3ViIjoic3Vuc21hcnQiLCJpYXQiOjE3NTI1NzgzODcsImV4cCI6MTc1MjU3ODY4NywiYXV0aG9yaXRpZXMiOlsiUk9MRV9VU0VSIl0sInJlZnJlc2hDb3VudCI6MCwidHRsIjoxNzUyNTkyNzg3LCJhZ2VudCI6IjA2MTIwMSJ9.whYTiQ-4LVL6tIE4lLSFG6kKV_sOtk-lkGjoeKmhqLM' />    </form></body><script>var cookie = 'svToken=eyJhbGciOiJIUzI1NiJ9.eyJqdGkiOiIyNWI4NWMwYi0yNGI2LTQ4YjEtOTRhOC02YjkzYTYxMTM3NjgiLCJpc3MiOiJzdW5saWZlIiwiYXVkIjoic3VudmlzdWFsIiwic3ViIjoic3Vuc21hcnQiLCJpYXQiOjE3NTI1NzgzODcsImV4cCI6MTc1MjU3ODY4NywiYXV0aG9yaXRpZXMiOlsiUk9MRV9VU0VSIl0sInJlZnJlc2hDb3VudCI6MCwidHRsIjoxNzUyNTkyNzg3LCJhZ2VudCI6IjA2MTIwMSJ9.whYTiQ-4LVL6tIE4lLSFG6kKV_sOtk-lkGjoeKmhqLM'; document.cookie = cookie; document.getElementById(\"TheForm\").submit();</script></html>"

    
    const newWindow = window.open('', '_blank');
    newWindow?.document.write(html);
    newWindow?.document.close();
  }
  title = 'parallax';
  steps = [
    {
      label: 'Submitted',
      status: 'completed',
      icon: 'check'
    },
    {
      label: 'Processing',
      status: 'pending',
      icon: 'warning',
      message: 'Apologies, there seems to be some delay. Please check the submission status later or contact SunSmart helpdesk for enquiries.'
    },
    {
      label: 'Completed',
      status: 'notStarted',
      icon: 'circle'
    },
    {
      label: 'Verification',
      status: 'notStarted',
      icon: 'circle'
    },
    {
      label: 'Finalized',
      status: 'notStarted',
      icon: 'circle'
    }
  ]
}
